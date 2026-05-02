from sqlalchemy.orm import Session
from typing import List
from app.schemas.evaluation import EvaluationTestCase, EvaluationResult, EvaluationReport
from app.services.qa_service import QAService
from app.schemas.retrieval import QARequest
import re

class EvaluationService:
    """Service for evaluating the RAG pipeline."""

    @staticmethod
    def run_suite(db: Session, test_cases: List[EvaluationTestCase]) -> EvaluationReport:
        results = []
        passed_count = 0

        for case in test_cases:
            # 1. Execute QA
            qa_request = QARequest(query=case.query, top_k=3)
            qa_response = QAService.ask(db, qa_request)

            # 2. Evaluate
            actual_answer = qa_response.answer.lower()
            top_score = qa_response.supporting_chunks[0].score if qa_response.supporting_chunks else 0.0
            
            # Grounding check:
            # If it's supposed to be "I don't know", check for common refusal patterns
            is_refusal = any(phrase in actual_answer for phrase in ["don't know", "do not know", "no information", "not mentioned", "unfortunately"])
            
            grounded = True
            details = ""

            if case.must_know_dont_know:
                if not is_refusal:
                    grounded = False
                    details = "Expected refusal but got an answer."
            else:
                # Check for keywords
                missing_keywords = [kw for kw in case.expected_keywords if kw.lower() not in actual_answer]
                if missing_keywords:
                    grounded = False
                    details = f"Missing keywords: {', '.join(missing_keywords)}"
                
                # If we have no supporting chunks but the case WAS supposed to be relevant
                if case.expected_type == "relevant" and not qa_response.supporting_chunks:
                    grounded = False
                    details += " No relevant chunks retrieved above threshold."

            # 3. Finalize Result
            res = EvaluationResult(
                test_case_id=case.id,
                query=case.query,
                actual_answer=qa_response.answer,
                retrieved_chunk_count=len(qa_response.supporting_chunks),
                top_score=top_score,
                is_grounded_check=grounded,
                passed=grounded,
                details=details
            )
            results.append(res)
            if grounded:
                passed_count += 1

        total = len(test_cases)
        return EvaluationReport(
            total_tests=total,
            passed_count=passed_count,
            failed_count=total - passed_count,
            pass_rate=(passed_count / total * 100) if total > 0 else 0,
            results=results
        )
