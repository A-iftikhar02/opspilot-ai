import pytest
from app.models.ticket import TicketStatus, TicketPriority

def test_create_ticket(client):
    """Test creating a new ticket with production fields."""
    ticket_payload = {
        "user_query": "I can't log in to my account",
        "user_email": "user@example.com"
    }
    response = client.post("/api/v1/tickets/", json=ticket_payload)
    
    assert response.status_code == 201
    data = response.json()["data"]
    assert data["user_query"] == ticket_payload["user_query"]
    assert data["user_email"] == ticket_payload["user_email"]
    assert data["status"] == "OPEN"
    assert data["priority"] == "MEDIUM"
    assert data["resolution_note"] is None

def test_read_tickets(client):
    """Test fetching a list of tickets."""
    client.post("/api/v1/tickets/", json={"user_query": "Query 1"})
    client.post("/api/v1/tickets/", json={"user_query": "Query 2"})
    
    response = client.get("/api/v1/tickets/")
    assert response.status_code == 200
    data = response.json()["data"]
    assert len(data) >= 2

def test_update_ticket_full(client):
    """Test updating multiple ticket fields."""
    create_response = client.post("/api/v1/tickets/", json={"user_query": "Initial query"})
    ticket_id = create_response.json()["data"]["id"]
    
    update_payload = {
        "status": "IN_PROGRESS",
        "priority": "HIGH",
        "resolution_note": "Investigating the issue"
    }
    response = client.patch(f"/api/v1/tickets/{ticket_id}", json=update_payload)
    
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["status"] == "IN_PROGRESS"
    assert data["priority"] == "HIGH"
    assert data["resolution_note"] == "Investigating the issue"

def test_update_ticket_status_invalid(client):
    """Test updating with invalid enum values."""
    create_response = client.post("/api/v1/tickets/", json={"user_query": "Invalid test"})
    ticket_id = create_response.json()["data"]["id"]
    
    response = client.patch(f"/api/v1/tickets/{ticket_id}", json={"status": "not_real_status"})
    assert response.status_code == 422

def test_read_ticket_not_found(client):
    """Test 404 handling."""
    response = client.get("/api/v1/tickets/9999")
    assert response.status_code == 404
