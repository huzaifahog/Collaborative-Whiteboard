package com.whiteboard.services;

import com.whiteboard.models.Board;
import com.whiteboard.repositories.BoardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class CanvasService {

    @Autowired
    private BoardRepository boardRepository;

    public void saveCanvasState(String boardId, Object canvasState) {
        Optional<Board> boardOpt = boardRepository.findById(boardId);
        if (boardOpt.isPresent()) {
            Board board = boardOpt.get();
            board.setCanvasData(canvasState);
            boardRepository.save(board);
        }
    }
}
