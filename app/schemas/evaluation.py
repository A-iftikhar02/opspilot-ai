from pydantic import BaseModel
from typing import List, Optional, Any

class EvaluationTestCase(BaseModel):
    id: str
    query: str
    expected_type: str  # "relevant", "irrelevant", "edge_case"
    expected_keywords: List[str] = []
    must_know_dont_know: bool = False

class EvaluationResult(BaseModel):
    test_case_id: str
    query: str
    actual_answer: str
    retrieved_chunk_count: int
    top_score: float
    is_grounded_check: bool  # Simple heuristic: contains expected keywords or "don't know"
    passed: bool
    details: Optional[str] = None

class EvaluationReport(BaseModel):
    total_tests: int
    passed_count: int
    failed_count: int
    pass_rate: float
    results: List[EvaluationResult]
