import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { fabric } from 'fabric';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { getBoard } from '../../api/api';
import { PenTool, Eraser, Trash2, Save } from 'lucide-react';

const SOCKET_URL = 'http://localhost:8080/ws';

const Whiteboard = () => {
  const { boardId } = useParams();
  const canvasRef = useRef(null);
  const [canvas, setCanvas] = useState(null);
  const [stompClient, setStompClient] = useState(null);
  const [isReady, setIsReady] = useState(false);
  
  // Tool state
  const [color, setColor] = useState('#6366f1');
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState('pen'); // pen, eraser

  // Ref to track if the current change is from the socket to prevent echo loops
  const isReceiving = useRef(false);

  // Initialize Canvas and fetch initial state
  useEffect(() => {
    const initCanvas = new fabric.Canvas(canvasRef.current, {
      isDrawingMode: true,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#fafafa'
    });
    
    initCanvas.freeDrawingBrush.color = color;
    initCanvas.freeDrawingBrush.width = brushSize;

    setCanvas(initCanvas);

    // Fetch initial state from DB
    const loadState = async () => {
      try {
        const response = await getBoard(boardId);
        if (response.data.canvasData) {
          isReceiving.current = true;
          initCanvas.loadFromJSON(response.data.canvasData, initCanvas.renderAll.bind(initCanvas), (o, object) => {
            isReceiving.current = false;
          });
        }
      } catch (err) {
        console.error("Failed to load board state", err);
      }
    };
    
    loadState();

    // Handle window resize
    const handleResize = () => {
      initCanvas.setWidth(window.innerWidth);
      initCanvas.setHeight(window.innerHeight);
      initCanvas.renderAll();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      initCanvas.dispose();
    };
  }, [boardId]);

  // Handle Tool Changes
  useEffect(() => {
    if (!canvas) return;
    
    if (tool === 'eraser') {
      canvas.freeDrawingBrush.color = '#fafafa'; // background color to simulate erase
      canvas.freeDrawingBrush.width = brushSize * 3;
    } else {
      canvas.freeDrawingBrush.color = color;
      canvas.freeDrawingBrush.width = brushSize;
    }
  }, [canvas, tool, color, brushSize]);

  // STOMP WebSocket setup
  useEffect(() => {
    if (!canvas) return;

    const client = new Client({
      // We use webSocketFactory for SockJS support
      webSocketFactory: () => new SockJS(SOCKET_URL),
      debug: (msg) => console.log(msg),
      reconnectDelay: 5000,
      onConnect: () => {
        setIsReady(true);
        // Subscribe to broadcasts
        client.subscribe(`/topic/board/${boardId}`, (message) => {
          const action = JSON.parse(message.body);
          handleIncomingAction(action);
        });
      },
    });

    client.activate();
    setStompClient(client);

    return () => {
      client.deactivate();
    };
  }, [canvas, boardId]);

  // Handle incoming STOMP actions
  const handleIncomingAction = useCallback((action) => {
    if (!canvas) return;
    
    isReceiving.current = true; // Block emit
    
    if (action.type === 'clear') {
      canvas.clear();
      canvas.backgroundColor = '#fafafa';
      canvas.renderAll();
    } else if (action.type === 'object-added' || action.type === 'path-created') {
      fabric.util.enlivensObjects([action.data], (objects) => {
        objects.forEach((obj) => {
          canvas.add(obj);
        });
        canvas.renderAll();
      });
    } else if (action.type === 'object-modified') {
      const objData = action.data;
      const targetObj = canvas.getObjects().find(o => o.id === objData.id); // Assuming we attach IDs, though Fabric.js paths usually don't have natural IDs, we might fallback to index or complex identifiers.
      if (targetObj) {
         targetObj.set(objData);
         canvas.renderAll();
      }
    }
    
    setTimeout(() => { isReceiving.current = false; }, 50);
  }, [canvas]);

  // Emit actions
  useEffect(() => {
    if (!canvas || !stompClient || !isReady) return;

    // Attach UUID to objects so we can track them
    const generateId = () => Math.random().toString(36).substr(2, 9);

    const onPathCreated = (e) => {
      if (isReceiving.current) return;
      
      const path = e.path;
      path.id = generateId(); // Assign ID
      
      const action = {
        type: 'path-created',
        data: path.toJSON(['id'])
      };
      
      stompClient.publish({
        destination: `/app/board/${boardId}/draw`,
        body: JSON.stringify(action)
      });
      triggerDebouncedSave();
    };

    const onObjectModified = (e) => {
      if (isReceiving.current) return;
      const target = e.target;
      if (!target.id) target.id = generateId();
      
      const action = {
        type: 'object-modified',
        data: target.toJSON(['id'])
      };
      stompClient.publish({
        destination: `/app/board/${boardId}/draw`,
        body: JSON.stringify(action)
      });
      triggerDebouncedSave();
    };

    canvas.on('path:created', onPathCreated);
    canvas.on('object:modified', onObjectModified);

    return () => {
      canvas.off('path:created', onPathCreated);
      canvas.off('object:modified', onObjectModified);
    };
  }, [canvas, stompClient, isReady, boardId]);

  let timeoutRef = useRef();
  const triggerDebouncedSave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      if (canvas && stompClient && isReady) {
        stompClient.publish({
          destination: `/app/board/${boardId}/save`,
          body: JSON.stringify(canvas.toJSON(['id']))
        });
      }
    }, 3000); // 3 seconds after last draw
  };

  const handleClear = () => {
    if (!canvas || !stompClient) return;
    canvas.clear();
    canvas.backgroundColor = '#fafafa';
    canvas.renderAll();
    
    const action = { type: 'clear' };
    stompClient.publish({
      destination: `/app/board/${boardId}/draw`,
      body: JSON.stringify(action)
    });
    triggerDebouncedSave();
  };

  return (
    <div className="canvas-container">
      <div className="tools-overlay">
        <button className={`tool-btn ${tool === 'pen' ? 'active' : ''}`} onClick={() => setTool('pen')}>
          <PenTool size={20} />
        </button>
        <button className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`} onClick={() => setTool('eraser')}>
          <Eraser size={20} />
        </button>
        
        <div style={{ width: '1px', background: 'var(--border)', margin: '0 5px' }}></div>
        
        <input 
          type="color" 
          value={color} 
          onChange={(e) => { setColor(e.target.value); setTool('pen'); }}
          style={{ width: '30px', height: '30px', padding: '0', border: 'none', borderRadius: '50%', cursor: 'pointer', background: 'transparent' }}
        />
        
        <input 
          type="range" 
          min="1" max="50" 
          value={brushSize} 
          onChange={(e) => setBrushSize(parseInt(e.target.value))}
          style={{ width: '80px' }}
        />
        
        <div style={{ width: '1px', background: 'var(--border)', margin: '0 5px' }}></div>
        
        <button className="tool-btn" onClick={handleClear} style={{ color: 'var(--secondary)' }}>
          <Trash2 size={20} />
        </button>
      </div>
      
      <canvas ref={canvasRef} />
    </div>
  );
};

export default Whiteboard;
