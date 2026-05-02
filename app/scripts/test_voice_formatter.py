from app.utils.voice import shape_voice_response

def test_voice_formatting():
    test_cases = [
        {
            "name": "User's Bad Example",
            "text": "You're experiencing an issue. With your request. It's possible the dashboard is unavailable due to scheduled maintenance. Maintenance occurs every Sunday at 02:00 UTC and can last up to 15 minutes.",
            "action": "qa",
            "expected_contains": ["dashboard is unavailable"]
        },
        {
            "name": "Hybrid/Ticket Example",
            "text": "You're experiencing an issue with your request.\n\nTry:\n• Check your internet connection\n\nSince this issue is unresolved, I've created a support ticket.",
            "action": "qa_and_ticket",
            "expected_contains": ["created a support ticket"]
        },
        {
            "name": "Long Q&A Example",
            "text": "To reset your password, go to the settings page. Click on the security tab and then select 'Change Password'. You will receive an email with instructions shortly after.",
            "action": "qa",
            "expected_contains": ["go to the settings page"]
        }
    ]

    print("\n--- VOICE FORMATTER VERIFICATION ---\n")
    for case in test_cases:
        output = shape_voice_response(case["text"], case["action"])
        print(f"TEST: {case['name']}")
        print(f"INPUT: {case['text'][:100]}...")
        print(f"OUTPUT: {output}")
        print(f"SENTENCE COUNT: {output.count('.') + output.count('!') + output.count('?')}")
        print("-" * 40)

if __name__ == "__main__":
    test_voice_formatting()
