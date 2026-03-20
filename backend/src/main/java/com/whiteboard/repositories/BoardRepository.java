package com.whiteboard.repositories;

import com.whiteboard.models.Board;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface BoardRepository extends MongoRepository<Board, String> {
}
