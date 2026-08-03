import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def create_element(name):
    return OxmlElement(name)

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

    # Styles Setup
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Calibri'
    normal_style.font.size = Pt(11)
    normal_style.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

    # TITLE
    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_title = title_p.add_run("THESIS & PROJECT PROPOSAL")
    run_title.font.name = 'Arial'
    run_title.font.size = Pt(24)
    run_title.font.bold = True
    run_title.font.color.rgb = RGBColor(0x09, 0x57, 0xD0) # Brand Blue

    # SUBTITLE
    sub_p = doc.add_paragraph()
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_p.paragraph_format.space_after = Pt(24)
    run_sub = sub_p.add_run("Personalized Context-Aware Recommendation, De-escalation and Interactive 3D Avatar System for Autism Support Companions\n(Autism အထောက်အကူပြု Virtual Companion နှင့် Caregiver Portal စနစ်)")
    run_sub.font.name = 'Calibri'
    run_sub.font.size = Pt(13)
    run_sub.font.bold = True
    run_sub.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    def add_heading_1(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(16)
        h.paragraph_format.space_after = Pt(6)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Arial'
        run.font.size = Pt(16)
        run.font.bold = True
        run.font.color.rgb = RGBColor(0x09, 0x57, 0xD0)
        return h

    def add_heading_2(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(12)
        h.paragraph_format.space_after = Pt(4)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Arial'
        run.font.size = Pt(13)
        run.font.bold = True
        run.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
        return h

    def add_body(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.line_spacing = 1.15
        run = p.add_run(text)
        return p

    def add_bullet(bold_prefix, text):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(4)
        run_b = p.add_run(bold_prefix)
        run_b.bold = True
        run_b.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
        p.add_run(text)
        return p

    # EXECUTIVE SUMMARY
    add_heading_1("Executive Summary")
    add_body(
        "Children with Autism Spectrum Disorder (ASD) frequently experience sensory overload, emotional anxiety, and meltdowns triggered by environmental stimuli, routine changes, or acoustic stress. Traditional intervention methods and standard digital applications often rely on static text, rigid non-interactive media, or manual caregiver supervision that fails to sustain child engagement or adapt dynamically to individual sensory thresholds."
    )
    add_body(
        "This thesis proposes an upgraded, production-tested Personalized Context-Aware Recommendation, Meltdown De-escalation, Interactive 3D Avatar, and Multi-Child Caregiver System designed specifically for ASD support. The solution features multimodal perception (voice acoustic analysis, text input for non-verbal children, and local 60 FPS MediaPipe Air Drawing gesture tracking), an Interactive 3D Avatar Expressive Action Engine (React Three Fiber), a Reinforcement Learning recommendation algorithm (Thompson Sampling with Time-Decay), and a Global Multi-Child Caregiver Portal with stacked priority alerts and unified media management."
    )

    # 1. PROBLEM STATEMENT
    add_heading_1("1. Problem Statement & Background")
    add_bullet("1. Lack of Personalization & Multi-Child Scalability: ", "Sensory thresholds vary widely among neurodivergent children. Caregivers monitoring multiple children face high cognitive overhead when tracking real-time distress levels across different rooms or activities.")
    add_bullet("2. Low Engagement in Static Digital Interventions: ", "Conventional 2D apps lose child interest rapidly, reducing therapeutic compliance during calming interventions.")
    add_bullet("3. Caregiver Overhead & Duplication Fatigue: ", "Managing content on a per-child basis leads to duplicate administration. Caregivers require a centralized global media management system with granular per-child safety overrides.")

    # 2. OBJECTIVES
    add_heading_1("2. Research & System Objectives")
    add_bullet("Curated Therapeutic Catalog & Sensory Safety: ", "Construct an expert-vetted database of calming content while automatically excluding high-frequency triggers, fast tempos, or jarring visual flashes.")
    add_bullet("Interactive 3D Avatar Expressive Engine: ", "Build a WebGL / React Three Fiber animation system mapping text and voice intents to dynamic 3D skeletal action clips (happy_dance.glb, dying.glb, breathing.glb).")
    add_bullet("Inclusive Multimodal Child Interface: ", "Provide text input for non-verbal communication, fixed control bar navigation, and 100% offline local MediaPipe Air Finger Tracking with smart Pen-Up / Pen-Down gesture control.")
    add_bullet("Global Multi-Child Caregiver Portal v3: ", "Feature stacked priority danger banners for active meltdowns, an account-level global media catalog with filter pills (All vs child name), real-time success rate % tracking, and parent burnout support.")

    # 3. SYSTEM ARCHITECTURE
    add_heading_1("3. System Architecture & UI Module Specifications")
    
    add_heading_2("3.1 Child Dashboard & Perception Pipeline")
    add_bullet("3D Avatar Viewport: ", "Centrally rendered 3D avatar executing dynamic animation clips based on AI intent classification.")
    add_bullet("Voice Chat Mode (my-MM): ", "Burmese speech recognition with real-time acoustic volume wave visualizer.")
    add_bullet("Air Drawing Pad (Local MediaPipe): ", "Local 60 FPS hand tracking (/public/mediapipe/hands/) operating 100% offline. Features smart gesture control (Index finger point = Pen Down / Write; Open Palm = Pen Up / Space) and high-contrast Groq Vision Llama 3.2 OCR analysis.")
    add_bullet("Sensory De-escalation Takeover (Meltdown Mode): ", "Full-screen sensory takeover with background dimming (opacity ~0.25), interactive breathing exercise, and reassuring Myanmar prompts ('ဆက်လုပ်မယ်', 'ပြီးပြီ').")

    add_heading_2("3.2 Multi-Child Caregiver Portal v3")
    add_bullet("Stacked Priority Alert Banners: ", "Danger-colored alert cards stacked vertically at the top of the portal whenever a child enters a meltdown state.")
    add_bullet("Multi-Child Overview Grid: ", "Compact summary cards displaying live emotion states, anxiety indices (%), and profile sensitivities.")
    add_bullet("Per-Child Detail Dashboard: ", "Structured into Overview | 7-Day & 24-Hr Stress Trends | Speech & Vision OCR Logs.")
    add_bullet("Global Media Management Catalog: ", "Single account-level catalog with filter pills ('အားလုံး', 'Hnin', 'Kaung', 'Su Su'), sensory safety tags ('တိတ်ဆိတ်', 'အသံကျယ်'), success rate %, and enable/disable toggles.")
    add_bullet("Caregiver Burnout Support: ", "Dedicated supportive section providing guided relaxation audio and parent stress relief exercises.")

    # 4. TECH STACK TABLE
    add_heading_1("4. Technology Architecture & Stack")
    
    table = doc.add_table(rows=1, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    hdr_cells = table.rows[0].cells
    headers = ["System Layer", "Technologies Selected", "Core Functional Purpose"]
    widths = [Inches(1.8), Inches(2.5), Inches(2.2)]

    for i, title in enumerate(headers):
        hdr_cells[i].text = title
        set_cell_background(hdr_cells[i], "0957D0")
        set_cell_margins(hdr_cells[i])
        hdr_cells[i].width = widths[i]
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for run in p.runs:
            run.font.bold = True
            run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
            run.font.size = Pt(10)

    stack_data = [
        ("Frontend & 3D", "Next.js 14 (App Router), React, Three.js, React Three Fiber, Tailwind CSS", "Child Dashboard & Caregiver Portal UI, 3D WebGL Avatar Rendering"),
        ("3D Assets", "Mixamo GLB Models (avatar.glb, happy_dance.glb, dying.glb)", "Skeletal action clips & therapeutic animation execution"),
        ("Client Perception", "MediaPipe Hands WebAssembly, HTML5 Canvas API", "100% Offline Local Air Drawing gesture tracking & tremor scoring"),
        ("Backend Gateway", "Node.js, Express, Socket.io, TypeScript, Prisma ORM", "Real-time WebSocket events, session auth, database persistence"),
        ("AI / ML Microservice", "Python 3.11, FastAPI, Librosa, NumPy", "Acoustic feature extraction, ML emotion scoring, intent classification"),
        ("LLM & Vision AI", "Groq API (llama-3.1-8b-instant, llama-3.2-11b-vision-preview)", "Burmese conversational agent & handwriting OCR vision analysis"),
        ("Database", "PostgreSQL", "Relational persistence for profiles, routines, and media logs")
    ]

    for row_idx, (layer, tech, purpose) in enumerate(stack_data):
        row_cells = table.add_row().cells
        bg_color = "F7FAFC" if row_idx % 2 == 1 else "FFFFFF"
        for i, val in enumerate([layer, tech, purpose]):
            row_cells[i].text = val
            set_cell_background(row_cells[i], bg_color)
            set_cell_margins(row_cells[i])
            row_cells[i].width = widths[i]
            p = row_cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.font.size = Pt(9.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # 5. THESIS OUTLINE
    add_heading_1("5. Thesis Chapter Outline")
    add_bullet("Chapter 1: Introduction — ", "Background on ASD sensory processing, 3D interactive virtual companion vision, and multi-child caregiver monitoring scope.")
    add_bullet("Chapter 2: Literature Review — ", "Neurodivergent UI/UX predictability, acoustic stress analysis, caregiver burnout in special needs parenting, and Multi-Armed Bandit reinforcement learning.")
    add_bullet("Chapter 3: System Design & Methodology — ", "Architecture v3, stacked meltdown alerts, global media catalog design, local MediaPipe gesture perception, and Thompson Sampling recommendation algorithm.")
    add_bullet("Chapter 4: Implementation & Experimental Results — ", "Evaluation of 3D WebGL render frame rates (>=30 FPS), Speech/Air Drawing OCR accuracy, real-time alert latency, and recommendation convergence.")
    add_bullet("Chapter 5: Conclusion & Future Work — ", "Ethical AI considerations, therapeutic efficacy evaluation, and roadmap for future expansions.")

    # Save to file
    output_path = "/home/hsh/Documents/ME/Autism/Finalized_Project_Proposal.docx"
    doc.save(output_path)
    print(f"Successfully generated proposal document at: {output_path}")

if __name__ == "__main__":
    generate_document()
