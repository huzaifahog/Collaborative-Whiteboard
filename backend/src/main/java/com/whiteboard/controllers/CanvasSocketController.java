package com.whiteboard.controllers;

import com.whiteboard.services.CanvasService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;


@Controller
public class CanvasSocketController {

    @Autowired
    private CanvasService canvasService;

    /**
     * Handles real-time drawing events.
     * Clients send messages to /app/board/{boardId}/draw
     * Those messages are immediately broadcast to /topic/board/{boardId}
     */
    @MessageMapping("/board/{boardId}/draw")
    @SendTo("/topic/board/{boardId}")
    public Object handleDrawing(@DestinationVariable String boardId, @Payload Object drawingEvent) {
        // We just pass it through so other clients can render it.
        return drawingEvent;
    }

    /**
     * Handles debounced saving of the entire canvas state.
     * Clients send messages to /app/board/{boardId}/save with the full JSON state.
     */
    @MessageMapping("/board/{boardId}/save")
    public void saveCanvasState(@DestinationVariable String boardId, @Payload Object fullCanvasState) {
        canvasService.saveCanvasState(boardId, fullCanvasState);
    }
}
