package com.whiteboard.controllers;

import com.whiteboard.models.Board;
import com.whiteboard.models.User;
import com.whiteboard.payload.BoardRequest;
import com.whiteboard.repositories.BoardRepository;
import com.whiteboard.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.Optional;

@RestController
@RequestMapping("/api/boards")
public class BoardController {

    @Autowired
    BoardRepository boardRepository;

    @Autowired
    UserRepository userRepository;

    @Autowired
    PasswordEncoder encoder;

    @PostMapping("/create")
    public ResponseEntity<?> createBoard(@RequestBody BoardRequest boardRequest) {
        UserDetails userDetails = (UserDetails) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        User user = userRepository.findByUsername(userDetails.getUsername()).orElse(null);

        if (user == null) {
            return ResponseEntity.badRequest().body("Error: User not found!");
        }

        String hashedPassword = boardRequest.isProtected() ? encoder.encode(boardRequest.getPassword()) : null;

        Board board = new Board(user.getId(), boardRequest.getName(), boardRequest.isProtected(), hashedPassword, null);
        Board savedBoard = boardRepository.save(board);

        if (user.getOwnedBoardIds() == null) {
            user.setOwnedBoardIds(new ArrayList<>());
        }
        user.getOwnedBoardIds().add(savedBoard.getId());
        userRepository.save(user);

        return ResponseEntity.ok(savedBoard);
    }

    @GetMapping("/{boardId}")
    public ResponseEntity<?> getBoard(@PathVariable String boardId) {
        Optional<Board> boardOpt = boardRepository.findById(boardId);
        if (boardOpt.isPresent()) {
            Board board = boardOpt.get();
            // In a real app, don't return the hashed password. 
            // We set it to null for the response payload safely.
            board.setPassword(null);
            return ResponseEntity.ok(board);
        }
        return ResponseEntity.notFound().build();
    }
}
