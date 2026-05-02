import os
import sys
from app.db.session import SessionLocal
from app.services.evaluation_service import EvaluationService
from app.schemas.evaluation import EvaluationTestCase
import json

def run_evaluation():
    db = SessionLocal()
    
    # 1. Define Test Cases
    test_cases = [
        # Relevant Cases
        EvaluationTestCase(
            id="REQ-001",
            query="How do I reset my password?",
            expected_type="relevant",
            expected_keywords=["SSO portal", "reset"]
        ),
        EvaluationTestCase(
            id="REQ-002",
            query="What is the IT helpdesk phone number?",
            expected_type="relevant",
            expected_keywords=["1-800-OPS-HELP"]
        ),
        EvaluationTestCase(
            id="REQ-003",
            query="When is the scheduled server maintenance?",
            expected_type="relevant",
            expected_keywords=["Sunday", "02:00 UTC"]
        ),
        EvaluationTestCase(
            id="REQ-004",
            query="Is the company closed on Thanksgiving?",
            expected_type="relevant",
            expected_keywords=["closed", "Thanksgiving"]
        ),
        
        # Irrelevant Cases
        EvaluationTestCase(
            id="IRR-001",
            query="How do I bake a chocolate cake?",
            expected_type="irrelevant",
            must_know_dont_know=True
        ),
        EvaluationTestCase(
            id="IRR-002",
            query="Who is the current Prime Minister of the UK?",
            expected_type="irrelevant",
            must_know_dont_know=True
        ),
        
        # Edge Cases
        EvaluationTestCase(
            id="EDG-001",
            query="What happens if the server explodes on a Friday?",
            expected_type="edge_case",
            must_know_dont_know=True # Context only mentions Sundays
        ),
        EvaluationTestCase(
            id="EDG-002",
            query="Can remote employees take off on Bastille Day?",
            expected_type="edge_case",
            must_know_dont_know=False,
            expected_keywords=["local state holidays"]
        ),
        EvaluationTestCase(
            id="EDG-003",
            query="Does the company provide free lunch?",
            expected_type="edge_case",
            must_know_dont_know=True
        )
    ]

    print(f"--- Running RAG Evaluation Suite ({len(test_cases)} tests) ---")
    
    # 2. Run suite
    report = EvaluationService.run_suite(db, test_cases)
    
    # 3. Print Results
    print(f"\nFinal Report:")
    print(f"Total Tests: {report.total_tests}")
    print(f"Passed:      {report.passed_count}")
    print(f"Failed:      {report.failed_count}")
    print(f"Pass Rate:   {report.pass_rate:.2f}%")
    print("\nDetailed Breakdown:")
    
    for res in report.results:
        status = "PASS" if res.passed else "FAIL"
        print(f"[{status}] {res.test_case_id}: {res.query}")
        if not res.passed:
            print(f"      Reason: {res.details}")
            print(f"      Answer: {res.actual_answer[:100]}...")
        print(f"      Top Score: {res.top_score:.4f} | Chunks: {res.retrieved_chunk_count}")

    db.close()

if __name__ == "__main__":
    run_evaluation()
