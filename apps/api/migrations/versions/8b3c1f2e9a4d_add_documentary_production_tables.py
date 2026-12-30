"""add_documentary_production_tables

Revision ID: 8b3c1f2e9a4d
Revises: 240450f438bf
Create Date: 2026-12-29 23:30:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "8b3c1f2e9a4d"
down_revision: Union[str, None] = "240450f438bf"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "documentary_projects",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("lesson_id", sa.String(length=36), nullable=True),
        sa.Column("course_id", sa.String(length=36), nullable=True),
        sa.Column("owner_user_id", sa.String(length=36), nullable=True),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("subject_name", sa.String(length=140), nullable=False),
        sa.Column("topic", sa.String(length=240), nullable=False),
        sa.Column("curriculum_code", sa.String(length=40), nullable=False),
        sa.Column("grade", sa.Integer(), nullable=False),
        sa.Column("language", sa.String(length=8), nullable=False),
        sa.Column("voice_id", sa.String(length=80), nullable=False),
        sa.Column("visual_style", sa.String(length=60), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("current_stage", sa.String(length=40), nullable=False),
        sa.Column("stage_progress_json", sa.JSON(), nullable=False),
        sa.Column("objectives_json", sa.JSON(), nullable=False),
        sa.Column("research_dossier_json", sa.JSON(), nullable=False),
        sa.Column("narrative_arc_json", sa.JSON(), nullable=False),
        sa.Column("storyboard_json", sa.JSON(), nullable=False),
        sa.Column("qc_report_json", sa.JSON(), nullable=False),
        sa.Column("final_video_asset_id", sa.String(length=36), nullable=True),
        sa.Column("poster_storage_key", sa.String(length=500), nullable=False),
        sa.Column("vtt_storage_key", sa.String(length=500), nullable=False),
        sa.Column("total_duration_ms", sa.Integer(), nullable=False),
        sa.Column("scientific_review_approved", sa.Boolean(), nullable=False),
        sa.Column("scientific_review_notes", sa.Text(), nullable=False),
        sa.Column("last_error", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["final_video_asset_id"], ["media_assets.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["lesson_id"], ["lessons.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["owner_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_documentary_projects_lesson_id", "documentary_projects", ["lesson_id"])
    op.create_index("ix_documentary_projects_course_id", "documentary_projects", ["course_id"])
    op.create_index("ix_documentary_projects_status", "documentary_projects", ["status"])

    op.create_table(
        "documentary_scenes",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("project_id", sa.String(length=36), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.Column("scene_key", sa.String(length=80), nullable=False),
        sa.Column("title", sa.String(length=220), nullable=False),
        sa.Column("narrative_role", sa.String(length=48), nullable=False),
        sa.Column("visual_format", sa.String(length=48), nullable=False),
        sa.Column("narration_text", sa.Text(), nullable=False),
        sa.Column("narration_language", sa.String(length=8), nullable=False),
        sa.Column("voice_id", sa.String(length=80), nullable=False),
        sa.Column("speech_speed", sa.Float(), nullable=False),
        sa.Column("visual_direction", sa.Text(), nullable=False),
        sa.Column("animation_instructions", sa.Text(), nullable=False),
        sa.Column("sound_design_instructions", sa.Text(), nullable=False),
        sa.Column("on_screen_text_json", sa.JSON(), nullable=False),
        sa.Column("asset_config_json", sa.JSON(), nullable=False),
        sa.Column("knowledge_check_json", sa.JSON(), nullable=True),
        sa.Column("textbook_note_json", sa.JSON(), nullable=False),
        sa.Column("start_ms", sa.Integer(), nullable=False),
        sa.Column("duration_ms", sa.Integer(), nullable=False),
        sa.Column("transition_type", sa.String(length=40), nullable=False),
        sa.Column("transition_ms", sa.Integer(), nullable=False),
        sa.Column("audio_storage_key", sa.String(length=500), nullable=False),
        sa.Column("audio_mime_type", sa.String(length=60), nullable=False),
        sa.Column("audio_duration_ms", sa.Integer(), nullable=False),
        sa.Column("word_timings_json", sa.JSON(), nullable=False),
        sa.Column("video_clip_storage_key", sa.String(length=500), nullable=False),
        sa.Column("preview_frame_storage_key", sa.String(length=500), nullable=False),
        sa.Column("render_status", sa.String(length=24), nullable=False),
        sa.Column("render_error", sa.Text(), nullable=False),
        sa.Column("render_engine_used", sa.String(length=60), nullable=False),
        sa.Column("scientific_verified", sa.Boolean(), nullable=False),
        sa.Column("scientific_notes", sa.Text(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["documentary_projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_doc_scenes_project_order", "documentary_scenes", ["project_id", "order_index"])

    op.create_table(
        "documentary_render_jobs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("project_id", sa.String(length=36), nullable=False),
        sa.Column("target_scene_id", sa.String(length=36), nullable=True),
        sa.Column("job_kind", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("current_stage", sa.String(length=40), nullable=False),
        sa.Column("logs_json", sa.JSON(), nullable=False),
        sa.Column("error_message", sa.Text(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["documentary_projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_documentary_render_jobs_project_id", "documentary_render_jobs", ["project_id"])
    op.create_index("ix_documentary_render_jobs_status", "documentary_render_jobs", ["status"])


def downgrade() -> None:
    op.drop_table("documentary_render_jobs")
    op.drop_table("documentary_scenes")
    op.drop_table("documentary_projects")
