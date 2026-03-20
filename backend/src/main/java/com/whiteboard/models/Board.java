package com.whiteboard.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "boards")
public class Board {

    @Id
    private String id;
    private String ownerId;
    private String name;
    private boolean isProtected;
    private String password; // Hash of the board password
    private Object canvasData; // To store the massive JSON Fabric.js payload

    public Board() {}

    public Board(String ownerId, String name, boolean isProtected, String password, Object canvasData) {
        this.ownerId = ownerId;
        this.name = name;
        this.isProtected = isProtected;
        this.password = password;
        this.canvasData = canvasData;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOwnerId() { return ownerId; }
    public void setOwnerId(String ownerId) { this.ownerId = ownerId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public boolean isProtected() { return isProtected; }
    public void setProtected(boolean isProtected) { this.isProtected = isProtected; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public Object getCanvasData() { return canvasData; }
    public void setCanvasData(Object canvasData) { this.canvasData = canvasData; }
}
