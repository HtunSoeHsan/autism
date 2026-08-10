import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

def set_cell_background(cell, fill_hex):
    tcPr = cell._element.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._element.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def generate_document():
    doc = docx.Document()

    # Set Margins
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # Base Styles Setup
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Arial'
    normal_style.font.size = Pt(11)
    normal_style.font.color.rgb = RGBColor(0x20, 0x21, 0x24) # Google Docs Dark Text

    PRIMARY_BLUE = RGBColor(0x1A, 0x73, 0xE8) # Google Docs Header Blue

    # ---------------------------------------------------------
    # MAIN DOCUMENT TITLE (Matching Screenshot Header)
    # ---------------------------------------------------------
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(0)
    title_p.paragraph_format.space_after = Pt(20)
    run_title = title_p.add_run("Project Proposal: AI-Based Virtual Companion for Autism Support")
    run_title.font.name = 'Arial'
    run_title.font.size = Pt(18)
    run_title.font.bold = True
    run_title.font.color.rgb = PRIMARY_BLUE

    def add_section_header(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(16)
        h.paragraph_format.space_after = Pt(6)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Arial'
        run.font.size = Pt(14)
        run.font.bold = True
        run.font.color.rgb = PRIMARY_BLUE
        return h

    def add_sub_header(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(12)
        h.paragraph_format.space_after = Pt(4)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Arial'
        run.font.size = Pt(12)
        run.font.bold = True
        run.font.color.rgb = PRIMARY_BLUE
        return h

    def add_body_p(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.line_spacing = 1.2
        run = p.add_run(text)
        run.font.name = 'Arial'
        run.font.size = Pt(11)
        return p

    def add_bullet_item(bold_prefix, text):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.line_spacing = 1.2
        
        run_b = p.add_run(bold_prefix)
        run_b.font.name = 'Arial'
        run_b.font.size = Pt(11)
        run_b.bold = True
        run_b.font.color.rgb = RGBColor(0x20, 0x21, 0x24)

        run_t = p.add_run(text)
        run_t.font.name = 'Arial'
        run_t.font.size = Pt(11)
        return p

    # ---------------------------------------------------------
    # 1. Project Title
    # ---------------------------------------------------------
    add_section_header("1. Project Title")
    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_after = Pt(14)
    r_title_text = p_title.add_run("AI-Based Virtual Companion for Autism Support")
    r_title_text.font.name = 'Arial'
    r_title_text.font.size = Pt(13)
    r_title_text.font.bold = True

    # ---------------------------------------------------------
    # 2. Executive Summary
    # ---------------------------------------------------------
    add_section_header("2. Executive Summary")
    add_body_p(
        "Children with Autism Spectrum Disorder (ASD) frequently experience sensory overload, emotional anxiety, and meltdowns triggered by environmental stimuli, routine changes, or acoustic stress. Traditional intervention methods and standard digital applications often rely on static text, rigid non-interactive media, or manual caregiver supervision that fails to sustain child engagement or adapt dynamically to individual sensory thresholds."
    )
    add_body_p(
        "This thesis proposes an upgraded, production-tested AI-Based Virtual Companion for Autism Support. The solution features multimodal perception (voice acoustic analysis, text input for non-verbal children, and local 60 FPS MediaPipe Air Drawing gesture tracking), an Interactive 3D Avatar Expressive Action Engine (React Three Fiber), a Reinforcement Learning recommendation algorithm (Thompson Sampling with Time-Decay), and a Global Multi-Child Caregiver Portal with stacked priority alerts and unified media management."
    )

    # ---------------------------------------------------------
    # 3. Project Objectives
    # ---------------------------------------------------------
    add_section_header("3. Project Objectives")
    
    add_bullet_item(
        "Sensory-Aware Therapeutic Filtering: ",
        "Construct an expert-vetted database of calming content while automatically excluding high-frequency triggers, fast tempos, or jarring visual flashes."
    )
    add_bullet_item(
        "Interactive 3D Avatar Engine: ",
        "Build a WebGL / React Three Fiber animation system mapping text and voice intents to dynamic 3D skeletal action clips (happy_dance.glb, dying.glb, breathing.glb)."
    )
    add_bullet_item(
        "Multimodal Perception (Voice & 100% Offline Air Drawing): ",
        "Provide Burmese speech recognition, text input for non-verbal children, and 100% offline local MediaPipe Air Finger Tracking with smart Pen-Up / Pen-Down gesture control."
    )
    add_bullet_item(
        "Multi-Child Caregiver Portal v3: ",
        "Feature stacked priority danger banners for active meltdowns, an account-level global media catalog with filter pills (All vs child name), real-time success rate % tracking, and parent burnout support."
    )

    # ---------------------------------------------------------
    # 4. Core Features & Architecture
    # ---------------------------------------------------------
    add_section_header("4. Core Features & Architecture")
    add_body_p("The system architecture is structured into two core components:")

    # Component A
    add_sub_header("A. Child Companion Dashboard (3D Avatar & Multimodal AI)")
    add_bullet_item(
        "3D Avatar Viewport: ",
        "Centrally rendered 3D avatar executing dynamic animation clips based on AI intent classification."
    )
    add_bullet_item(
        "Voice Chat Mode (my-MM): ",
        "Burmese speech recognition with real-time acoustic volume wave visualizer."
    )
    add_bullet_item(
        "Air Drawing Pad (Local MediaPipe): ",
        "Local 60 FPS hand tracking (/public/mediapipe/hands/) operating 100% offline. Features smart gesture control (Index finger point = Pen Down / Write; Open Palm = Pen Up / Space) and high-contrast Groq Vision Llama 3.2 OCR analysis."
    )
    add_bullet_item(
        "De-escalation Mode Takeover (Meltdown Mode): ",
        "Full-screen sensory takeover with background dimming (opacity ~0.25), interactive breathing exercise, and reassuring Myanmar prompts ('ဆက်လုပ်မယ်', 'ပြီးပြီ')."
    )

    # Component B
    add_sub_header("B. Multi-Child Caregiver Portal (Monitoring & Content Management)")
    add_bullet_item(
        "Stacked Priority Alert Banners: ",
        "Danger-colored alert cards stacked vertically at the top of the portal whenever a child enters a meltdown state."
    )
    add_bullet_item(
        "Multi-Child Overview Grid & Trend Dashboard: ",
        "Compact summary cards displaying live emotion states, anxiety indices (%), 7-Day & 24-Hr Stress Trends, Speech Transcripts, and Vision OCR Logs."
    )
    add_bullet_item(
        "Global Media Management Catalog: ",
        "Single account-level catalog with filter pills ('All', 'Hnin', 'Kaung', 'Su Su'), sensory safety tags ('Soft', 'Loud'), success rate %, and enable/disable toggles."
    )
    add_bullet_item(
        "Caregiver Burnout Support: ",
        "Dedicated supportive section providing guided relaxation audio and parent stress relief exercises."
    )

    # ---------------------------------------------------------
    # 5. Proposed Technology Stack
    # ---------------------------------------------------------
    add_section_header("5. Proposed Technology Stack")

    table = doc.add_table(rows=1, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    hdr_cells = table.rows[0].cells
    headers = ["Segment", "Technologies", "Key Functionality"]
    widths = [Inches(1.8), Inches(2.5), Inches(2.2)]

    for i, title in enumerate(headers):
        hdr_cells[i].text = title
        set_cell_background(hdr_cells[i], "1A73E8") # Google Docs Header Blue
        set_cell_margins(hdr_cells[i])
        hdr_cells[i].width = widths[i]
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for run in p.runs:
            run.font.name = 'Arial'
            run.font.bold = True
            run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
            run.font.size = Pt(10)

    stack_data = [
        ("Frontend & 3D", "Next.js 14 (App Router), React Three Fiber, Three.js, Tailwind CSS", "Child Dashboard & Caregiver Portal UI, 3D WebGL Avatar Rendering"),
        ("3D Character Assets", "Mixamo GLB Models (avatar.glb, happy_dance.glb, dying.glb)", "3D Avatar Character animation clip execution"),
        ("Client Perception", "MediaPipe Hands WebAssembly, HTML5 Canvas API", "100% Offline Local Air Drawing gesture tracking & tremor scoring"),
        ("Backend Gateway", "Node.js, Express, Socket.io, TypeScript, Prisma ORM", "Real-time WebSocket events, session auth, database persistence"),
        ("AI / ML Microservice", "Python 3.11, FastAPI, Librosa, NumPy", "Acoustic feature extraction, ML emotion scoring, intent classification"),
        ("LLM & Vision AI", "Groq API (llama-3.1-8b-instant, llama-3.2-11b-vision-preview)", "Burmese conversational agent & handwriting OCR vision analysis"),
        ("Database", "PostgreSQL", "Relational persistence for profiles, routines, and media logs")
    ]

    for row_idx, (layer, tech, purpose) in enumerate(stack_data):
        row_cells = table.add_row().cells
        bg_color = "F8F9FA" if row_idx % 2 == 1 else "FFFFFF"
        for i, val in enumerate([layer, tech, purpose]):
            row_cells[i].text = val
            set_cell_background(row_cells[i], bg_color)
            set_cell_margins(row_cells[i])
            row_cells[i].width = widths[i]
            p = row_cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.font.name = 'Arial'
                run.font.size = Pt(9.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # Save to file
    output_path = "/home/hsh/Documents/ME/Autism/Finalized_Project_Proposal.docx"
    doc.save(output_path)
    print(f"Successfully generated proposal document at: {output_path}")

if __name__ == "__main__":
    generate_document()
