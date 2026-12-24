"""Assessment grading, genuine student progress summary, achievements, question bank, and teacher analytics."""
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import (
    get_current_student_profile,
    get_current_teacher_profile,
    get_current_user,
)
from app.db.session import get_db
from app.models.entities import (
    Assessment,
    Classroom,
    Enrolment,
    LearningState,
    Lesson,
    Progress,
    Question,
    StudentAttempt,
    StudentProfile,
    Subject,
    TeacherProfile,
    User,
)
from app.schemas.api_schemas import CreateAssessmentRequest, SubmitAnswerRequest
from app.services_internal.grading import (
    grade_question_submission,
    update_student_learning_state,
)

router = APIRouter(prefix="/api/v1/assessments", tags=["assessments"])


@router.post("/submit")
def submit_question_attempt(
    payload: SubmitAnswerRequest,
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    question = db.scalar(select(Question).where(Question.id == payload.question_id))
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    prior_attempts_count = db.scalar(
        select(func.count(StudentAttempt.id)).where(
            StudentAttempt.student_id == student.id,
            StudentAttempt.question_id == question.id,
        )
    ) or 0

    is_correct, score, feedback, misconception = grade_question_submission(
        question,
        payload.submitted_answer,
        hints_used=payload.hints_used,
    )

    attempt = StudentAttempt(
        student_id=student.id,
        question_id=question.id,
        assessment_id=payload.assessment_id,
        lesson_id=payload.lesson_id or question.lesson_id,
        scene_id=payload.scene_id or question.scene_id,
        video_interaction_id=payload.video_interaction_id,
        submitted_answer_json=payload.submitted_answer,
        is_correct=is_correct,
        score_awarded=score,
        hints_used=payload.hints_used,
        response_time_ms=payload.response_time_ms,
        attempt_number=prior_attempts_count + 1,
        misconception_note=misconception,
        feedback_text=feedback,
    )
    db.add(attempt)

    learning_state = update_student_learning_state(
        db,
        student_id=student.id,
        subject_id=question.subject_id,
        concept_tag=question.concept_tag,
        is_correct=is_correct,
        hints_used=payload.hints_used,
    )
    db.commit()

    return {
        "attempt_id": attempt.id,
        "question_id": question.id,
        "is_correct": is_correct,
        "score_awarded": score,
        "max_points": question.points,
        "attempt_number": attempt.attempt_number,
        "feedback_text": feedback,
        "misconception_note": misconception,
        "next_hint": (
            question.hints_json[min(prior_attempts_count, len(question.hints_json) - 1)]
            if (not is_correct and question.hints_json)
            else None
        ),
        "learning_state": {
            "concept_tag": learning_state.concept_tag,
            "mastery_status": learning_state.mastery_status,
            "correct_attempts": learning_state.correct_attempts,
            "incorrect_attempts": learning_state.incorrect_attempts,
            "evidence_accuracy_pct": learning_state.evidence_accuracy_pct,
        },
    }


@router.get("/student/dashboard")
def get_student_dashboard_summary(
    student: StudentProfile = Depends(get_current_student_profile),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Return 100% genuine student learning progress, continue-learning queue, and earned achievements."""
    progress_rows = db.scalars(
        select(Progress)
        .where(Progress.student_id == student.id)
        .order_by(Progress.last_active_at.desc())
    ).all()

    continue_learning = []
    completed_lessons = []
    total_seconds = 0
    for pr in progress_rows:
        total_seconds += pr.time_spent_seconds
        les = db.scalar(select(Lesson).where(Lesson.id == pr.lesson_id))
        if not les or les.status != "published":
            continue
        item = {
            "lesson_id": les.id,
            "title": les.title,
            "title_ml": les.title_ml,
            "language": les.language,
            "completion_pct": pr.completion_pct,
            "current_scene_index": pr.current_scene_index,
            "last_active_at": pr.last_active_at.isoformat(),
        }
        if pr.status == "completed":
            completed_lessons.append(item)
        else:
            continue_learning.append(item)

    attempts = db.scalars(
        select(StudentAttempt)
        .where(StudentAttempt.student_id == student.id)
        .order_by(StudentAttempt.created_at.desc())
        .limit(15)
    ).all()

    states = db.scalars(select(LearningState).where(LearningState.student_id == student.id)).all()
    mastery_items = []
    proficient_or_mastered_count = 0
    for ls in states:
        if ls.mastery_status in ("proficient", "mastered"):
            proficient_or_mastered_count += 1
        subj = db.scalar(select(Subject).where(Subject.id == ls.subject_id))
        mastery_items.append(
            {
                "subject_id": ls.subject_id,
                "subject_name_en": subj.name_en if subj else "",
                "subject_name_ml": subj.name_ml if subj else "",
                "concept_tag": ls.concept_tag,
                "mastery_status": ls.mastery_status,
                "correct_attempts": ls.correct_attempts,
                "incorrect_attempts": ls.incorrect_attempts,
                "evidence_accuracy_pct": ls.evidence_accuracy_pct,
            }
        )

    # Genuine evidence-based achievements (empty until actually earned!)
    total_attempts = db.scalar(
        select(func.count(StudentAttempt.id)).where(StudentAttempt.student_id == student.id)
    ) or 0
    correct_attempts_all = db.scalar(
        select(func.count(StudentAttempt.id)).where(
            StudentAttempt.student_id == student.id,
            StudentAttempt.is_correct.is_(True),
        )
    ) or 0

    achievements: List[Dict[str, Any]] = []
    if len(progress_rows) >= 1:
        achievements.append(
            {
                "code": "first_exploration",
                "title_en": "First Step Explorer",
                "title_ml": "ആദ്യ ചുവട്",
                "description": "Started your first interactive lesson.",
            }
        )
    if len(completed_lessons) >= 1:
        achievements.append(
            {
                "code": "lesson_finisher",
                "title_en": "Scene Finisher",
                "title_ml": "പാഠം പൂർത്തിയാക്കി",
                "description": f"Completed {len(completed_lessons)} full lesson(s).",
            }
        )
    if correct_attempts_all >= 3:
        achievements.append(
            {
                "code": "problem_solver",
                "title_en": "Careful Problem Solver",
                "title_ml": "മിടുക്കൻ ഉത്തരങ്ങൾ",
                "description": f"Solved {correct_attempts_all} learning questions accurately.",
            }
        )
    if proficient_or_mastered_count >= 1:
        achievements.append(
            {
                "code": "concept_proficient",
                "title_en": "Concept Builder",
                "title_ml": "ആശയ വ്യക്തത",
                "description": f"Reached proficiency in {proficient_or_mastered_count} concept(s) through verified evidence.",
            }
        )

    return {
        "student_name": user.display_name,
        "preferred_language": user.preferred_language,
        "grade": student.grade,
        "daily_limit_minutes": student.daily_limit_minutes,
        "study_minutes_total": round(total_seconds / 60.0, 1),
        "completed_lessons_count": len(completed_lessons),
        "total_question_attempts": total_attempts,
        "correct_question_attempts": correct_attempts_all,
        "continue_learning": continue_learning,
        "completed_lessons": completed_lessons,
        "recent_activity": [
            {
                "attempt_id": a.id,
                "lesson_id": a.lesson_id,
                "is_correct": a.is_correct,
                "score_awarded": a.score_awarded,
                "created_at": a.created_at.isoformat(),
            }
            for a in attempts
        ],
        "learning_states": mastery_items,
        "achievements": achievements,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_teacher_assessment(
    payload: CreateAssessmentRequest,
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")

    q_ids: List[str] = []
    for q_in in payload.questions:
        q = Question(
            author_teacher_id=teacher.id,
            subject_id=subj.id,
            lesson_id=payload.lesson_id,
            question_type=q_in.question_type,
            language=q_in.language,
            difficulty=q_in.difficulty,
            concept_tag=q_in.concept_tag,
            prompt_text=q_in.prompt_text,
            options_json=q_in.options_json,
            correct_answer_json=q_in.correct_answer_json,
            hints_json=q_in.hints_json,
            explanation_text=q_in.explanation_text,
            points=q_in.points,
        )
        db.add(q)
        db.flush()
        q_ids.append(q.id)

    assessment = Assessment(
        lesson_id=payload.lesson_id,
        class_id=payload.class_id,
        subject_id=subj.id,
        author_teacher_id=teacher.id,
        title=payload.title.strip(),
        assessment_kind=payload.assessment_kind,
        passing_score_pct=payload.passing_score_pct,
        question_ids_json=q_ids,
        is_published=True,
    )
    db.add(assessment)
    db.commit()
    return {"id": assessment.id, "title": assessment.title, "question_count": len(q_ids)}


@router.get("/question-bank")
def list_teacher_question_bank(
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Return questions authored by this teacher plus sample curriculum bank questions."""
    rows = db.scalars(
        select(Question)
        .where((Question.author_teacher_id == teacher.id) | (Question.author_teacher_id.is_(None)))
        .order_by(Question.created_at.desc())
        .limit(100)
    ).all()
    return {
        "questions": [
            {
                "id": q.id,
                "question_type": q.question_type,
                "concept_tag": q.concept_tag,
                "difficulty": q.difficulty,
                "language": q.language,
                "prompt_text": q.prompt_text,
                "points": q.points,
                "is_own": q.author_teacher_id == teacher.id,
            }
            for q in rows
        ]
    }


@router.get("/teacher/analytics")
def get_teacher_analytics(
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Return strictly measured analytics for this teacher's lessons and enrolled students only."""
    own_lessons = db.scalars(select(Lesson).where(Lesson.author_teacher_id == teacher.id)).all()
    lesson_metrics = []
    for les in own_lessons:
        started_cnt = db.scalar(
            select(func.count(Progress.id)).where(Progress.lesson_id == les.id)
        ) or 0
        completed_cnt = db.scalar(
            select(func.count(Progress.id)).where(
                Progress.lesson_id == les.id,
                Progress.status == "completed",
            )
        ) or 0
        attempts_cnt = db.scalar(
            select(func.count(StudentAttempt.id)).where(StudentAttempt.lesson_id == les.id)
        ) or 0
        correct_cnt = db.scalar(
            select(func.count(StudentAttempt.id)).where(
                StudentAttempt.lesson_id == les.id,
                StudentAttempt.is_correct.is_(True),
            )
        ) or 0
        lesson_metrics.append(
            {
                "lesson_id": les.id,
                "title": les.title,
                "status": les.status,
                "version": les.current_version_number,
                "learners_started": started_cnt,
                "learners_completed": completed_cnt,
                "question_attempts": attempts_cnt,
                "accuracy_pct": round((correct_cnt / attempts_cnt) * 100, 1) if attempts_cnt > 0 else None,
            }
        )

    own_classes = db.scalars(select(Classroom).where(Classroom.teacher_id == teacher.id)).all()
    student_summaries = []
    seen_students = set()
    for cls in own_classes:
        enrols = db.scalars(select(Enrolment).where(Enrolment.class_id == cls.id)).all()
        for en in enrols:
            if en.student_id in seen_students:
                continue
            seen_students.add(en.student_id)
            sp = db.scalar(select(StudentProfile).where(StudentProfile.id == en.student_id))
            su = db.scalar(select(User).where(User.id == sp.user_id)) if sp else None
            if not sp or not su:
                continue
            comp = db.scalar(
                select(func.count(Progress.id)).where(
                    Progress.student_id == sp.id, Progress.status == "completed"
                )
            ) or 0
            states = db.scalars(select(LearningState).where(LearningState.student_id == sp.id)).all()
            student_summaries.append(
                {
                    "student_id": sp.id,
                    "display_name": su.display_name,
                    "grade": sp.grade,
                    "class_name": cls.name,
                    "completed_lessons": comp,
                    "concepts_tracked": len(states),
                    "needs_practice_concepts": [
                        s.concept_tag for s in states if s.mastery_status == "needs_practice"
                    ],
                }
            )

    return {
        "authored_lessons_total": len(own_lessons),
        "published_lessons_total": sum(1 for l in own_lessons if l.status == "published"),
        "classes_total": len(own_classes),
        "enrolled_students_total": len(student_summaries),
        "lesson_metrics": lesson_metrics,
        "student_summaries": student_summaries,
    }
