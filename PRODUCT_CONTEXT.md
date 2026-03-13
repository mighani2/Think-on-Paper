# Think on Paper — Product Context

## What Is It?

Think on Paper is a visual thinking tool that helps people process complex information through a structured three-step methodology. Users capture scattered thoughts on an interactive canvas, distill them into concise keywords, then reorganize them spatially to reveal connections and deepen understanding.

It is a web application with user accounts, persistent sessions, and a rich canvas-based workspace.

## The Problem

People struggle to retain and make sense of complex information. Traditional note-taking is passive — users write things down but never truly process them. This leads to shallow understanding, forgotten insights, and difficulty seeing how ideas connect.

## The Methodology

The product is built around three core principles:

1. **Make it Wrong (Brain Dump)** — Write everything down quickly, without filtering. The goal is to externalize thoughts and clear mental clutter. Perfectionism is the enemy at this stage.

2. **Make it Shorter (Distill)** — Reduce ideas to concise keywords and core concepts. Forced summarization requires deeper cognitive effort, which strengthens long-term memory.

3. **Make it Again (Reorganize)** — Arrange and group thoughts on the canvas. Draw connections between ideas with labeled relationships. Iterate on the layout to reveal the bigger picture.

This cycle can be repeated. Each pass deepens understanding and improves retention.

## Key Value Propositions

- **Improve Retention** — Summarizing into fewer words forces deeper processing, leading to stronger memory formation.
- **Visualize Connections** — Spatial arrangement and labeled edges reveal how concepts relate to each other.
- **Faster Problem-Solving** — Externalizing and organizing thoughts reduces overwhelm and clarifies next steps.

## Target Users

- **Students and learners** processing lecture material, textbooks, or research papers
- **Knowledge workers** organizing complex projects, strategies, or domain knowledge
- **Researchers** mapping relationships between concepts and building mental models
- **Writers** structuring ideas before drafting
- **Anyone** who thinks better when they can see their thoughts laid out spatially

## Core Features

### Interactive Canvas (Workspace)
- Infinite zoomable/pannable canvas powered by React Flow
- Double-click anywhere to create a new thought node
- Drag, resize, and position nodes freely
- Alignment snap guides for clean layouts
- Autosave with visual feedback (saves every 3 seconds)

### Thought Nodes
- Lightweight cards for individual ideas
- Inline text editing (double-click to edit)
- 9 color options per theme for visual categorization
- Rich text notes panel per node (bold, italic, lists, headings, code blocks)
- 4 connection handles (top, right, bottom, left)

### Connections (Edges)
- Draw relationships between any two thoughts
- Labeled connections with preset categories:
  - **Logical:** supports, contradicts, assumes
  - **Causal:** causes, enables, prevents
  - **Sequential:** leads to, depends on, follows from
  - **Comparative:** similar to, alternative to, differs from
  - **Reflective:** questions, refines, examples
- Configurable direction (forward, reverse, bidirectional)
- Adjustable thickness and bend/curve
- Optional ordering numbers to show sequence
- Rich text notes on edges

### Groups
- Resizable container nodes for clustering related thoughts
- Lock/unlock behavior — locked groups auto-parent thoughts dragged into them
- 9 group-specific color options
- Children maintain correct positions when groups are deleted or rearranged

### Visual Themes
Two complete themes that change the entire look and feel:
- **Neuron** — Organic blob shapes, animated dashed bezier edges, purple synaptic aesthetic. Feels biological and creative.
- **Clean** — Rectangular cards, smooth step-path edges, minimal slate styling. Feels professional and focused.

### Sessions & Persistence
- User accounts with email/password registration
- Multiple independent sessions (workspaces) per user
- Full state persistence: nodes, edges, positions, viewport, theme, settings
- Session dashboard with creation/modification timestamps
- Easy switching between sessions

## How a Typical Session Flows

1. User creates a new session or opens an existing one
2. Brain dump: rapidly double-click to create thought nodes, typing ideas as they come
3. Distill: edit nodes to shorten text to keywords and core phrases
4. Reorganize: drag nodes into spatial clusters, create groups, draw labeled connections
5. Deepen: add notes to nodes and edges for additional context
6. Iterate: revisit and refine the layout as understanding grows
7. Session auto-saves continuously; user can return anytime

## What It Is Not

- Not a traditional note-taking app (no documents, no linear text)
- Not a mind-mapping tool (no enforced hierarchy or central topic)
- Not a project management tool (no tasks, deadlines, or assignments)
- Not a whiteboard (purpose-built for the think-on-paper methodology, not freeform drawing)

## Tech Stack Summary

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, @xyflow/react v12
- **Backend:** Express.js, PostgreSQL, Prisma ORM
- **Auth:** JWT-based with session persistence
- **Hosting:** Self-hosted (no cloud service dependencies beyond the database)

## Current State

The product is functional with:
- Complete canvas workspace with all node, edge, and group features
- Two visual themes (neuron and clean) with dark mode support
- User authentication and multi-session persistence
- Landing page explaining the methodology
- No test framework configured yet
- No mobile-optimized experience yet
