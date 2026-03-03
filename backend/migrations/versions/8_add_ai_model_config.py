"""Add AI model configuration table for multi-model orchestration

Revision ID: 8_add_ai_model_config
Revises: 7_add_feature_tables
Create Date: 2026-03-02 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '8_add_ai_model_config'
down_revision = '7_add_feature_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create aiprovider enum type
    conn = op.get_bind()
    try:
        conn.execute("CREATE TYPE aiprovider AS ENUM ('anthropic', 'openai', 'groq', 'ollama')")
    except:
        pass

    # Create ai_model_configs table
    op.create_table(
        'ai_model_configs',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False, server_default=sa.text("gen_random_uuid()")),
        sa.Column('provider', sa.Enum('anthropic', 'openai', 'groq', 'ollama', name='aiprovider'), nullable=False),
        sa.Column('display_name', sa.String(length=120), nullable=False),
        sa.Column('model_id', sa.String(length=120), nullable=False),
        sa.Column('api_key', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('priority', sa.Integer(), nullable=False, server_default=sa.text('1')),
        sa.Column('temperature', sa.Float(), nullable=False, server_default=sa.text('0.3')),
        sa.Column('max_tokens', sa.Integer(), nullable=False, server_default=sa.text('2000')),
        sa.Column('timeout_seconds', sa.Integer(), nullable=False, server_default=sa.text('30')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_ai_model_configs_provider'), 'ai_model_configs', ['provider'], unique=False)
    op.create_index(op.f('ix_ai_model_configs_is_active'), 'ai_model_configs', ['is_active'], unique=False)

    # Seed default models (user can add more via settings page)
    op.execute("""
        INSERT INTO ai_model_configs (id, provider, display_name, model_id, priority, is_active)
        VALUES
            (gen_random_uuid(), 'anthropic', 'Claude Haiku', 'claude-haiku-4-5-20251001', 1, true),
            (gen_random_uuid(), 'openai', 'GPT-4o Mini', 'gpt-4o-mini', 2, true)
    """)


def downgrade() -> None:
    op.drop_index(op.f('ix_ai_model_configs_is_active'), table_name='ai_model_configs')
    op.drop_index(op.f('ix_ai_model_configs_provider'), table_name='ai_model_configs')
    op.drop_table('ai_model_configs')

    # Drop enum type
    conn = op.get_bind()
    try:
        conn.execute("DROP TYPE aiprovider")
    except:
        pass
