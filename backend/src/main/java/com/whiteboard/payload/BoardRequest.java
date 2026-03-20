package com.whiteboard.payload;

public class BoardRequest {
    private String name;
    private boolean isProtected;
    private String password;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public boolean isProtected() { return isProtected; }
    public void setProtected(boolean isProtected) { this.isProtected = isProtected; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
