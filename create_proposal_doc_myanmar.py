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

def generate_document_myanmar():
    doc = docx.Document()

    # Set Margins
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # Base Styles Setup
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Pyidaungsu'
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
    run_title.font.name = 'Pyidaungsu'
    run_title.font.size = Pt(18)
    run_title.font.bold = True
    run_title.font.color.rgb = PRIMARY_BLUE

    def add_section_header(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(16)
        h.paragraph_format.space_after = Pt(6)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Pyidaungsu'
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
        run.font.name = 'Pyidaungsu'
        run.font.size = Pt(12)
        run.font.bold = True
        run.font.color.rgb = PRIMARY_BLUE
        return h

    def add_body_p(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.line_spacing = 1.2
        run = p.add_run(text)
        run.font.name = 'Pyidaungsu'
        run.font.size = Pt(11)
        return p

    def add_bullet_item(bold_prefix, text):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.line_spacing = 1.2
        
        run_b = p.add_run(bold_prefix)
        run_b.font.name = 'Pyidaungsu'
        run_b.font.size = Pt(11)
        run_b.bold = True
        run_b.font.color.rgb = RGBColor(0x20, 0x21, 0x24)

        run_t = p.add_run(text)
        run_t.font.name = 'Pyidaungsu'
        run_t.font.size = Pt(11)
        return p

    # ---------------------------------------------------------
    # ၁။ Project Title
    # ---------------------------------------------------------
    add_section_header("၁။ Project Title")
    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_after = Pt(14)
    r_title_text = p_title.add_run("AI-Based Virtual Companion for Autism Support")
    r_title_text.font.name = 'Pyidaungsu'
    r_title_text.font.size = Pt(13)
    r_title_text.font.bold = True

    # ---------------------------------------------------------
    # ၂။ Executive Summary
    # ---------------------------------------------------------
    add_section_header("၂။ Executive Summary")
    add_body_p(
        "ယခု ပရောဂျက်သည် Autism Spectrum Disorder (ASD) ရှိသော ကလေးငယ်များအတွက် အာရုံခံစားမှုဆိုင်ရာ စိတ်ဖိစီးမှုများနှင့် စိုးရိမ်ပူပန်ခြင်း (Anxiety & Meltdowns) များကို အချိန်နှင့်တပြေးညီ ကူညီဖြေရှင်းပေးနိုင်မည့် AI အခြေပြု Virtual Companion နှင့် Caregiver Portal စနစ် တည်ဆောက်ရန် ရည်ရွယ်သည်။ ဤစနစ်အားဖြင့် ကလေးငယ်၏ အသံ၊ လေထဲတွင် ပုံဆွဲလက်ဟန်များ (Voice & Air Drawing Gestures) နှင့် Text Input များကို AI မှ ဆန်းစစ်၍ 3D Avatar အမူအရာ ပြသခြင်း၊ အသက်ရှူလေ့ကျင့်ခန်းများဖြင့် စိတ်ငြိမ်းအေးစေခြင်းနှင့် မိဘ/အုပ်ထိန်းသူများအတွက် Multi-Child Real-time Monitoring စနစ်များကို ထောက်ပံ့ပေးနိုင်မည် ဖြစ်သည်။"
    )

    # ---------------------------------------------------------
    # ၃။ Project Objectives
    # ---------------------------------------------------------
    add_section_header("၃။ Project Objectives")
    
    add_bullet_item(
        "Sensory-Aware Therapeutic Filtering: ",
        "Autism ကလေးငယ်များအတွက် သင့်လျော်ပြီး စိတ်ချရသော မီဒီယာစာရင်း တည်ဆောက်ကာ ကလေး၏ Sensory settings အလိုက် မသင့်လျော်သည့် အသံကျယ်/အလင်းပြန် မီဒီယာများကို အလိုအလျောက် စစ်ထုတ်ပေးနိုင်ရန်။"
    )
    add_bullet_item(
        "Interactive 3D Avatar Engine: ",
        "User က ရိုက်ထည့်လိုက်သော သို့မဟုတ် ပြောလိုက်သော စကားလုံး/အမိန့်များ (ဥပမာ- 'သေပြပါ' -> dying.glb၊ 'ပျော်တယ်' -> happy_dance.glb၊ 'အသက်ရှူမယ်' -> breathing.glb) အလိုက် 3D Character Avatar မှ အချိန်နှင့်တပြေးညီ အမူအရာများ လှုပ်ရှားပြသပေးနိုင်ရန်။"
    )
    add_bullet_item(
        "Multimodal Perception (Voice & 100% Offline Air Drawing): ",
        "မြန်မာစကားပြော အသံဆန်းစစ်ခြင်း၊ Non-verbal ကလေးများအတွက် Text Input စနစ်နှင့် 100% Offline ဖြင့် လေထဲတွင် လက်ညှိုးဖြင့် စာလုံးဆွဲနိုင်သည့် MediaPipe Finger Tracking စနစ် ထည့်သွင်းရန်။"
    )
    add_bullet_item(
        "Multi-Child Caregiver Portal v3: ",
        "Active Meltdown Alert များကို ထိပ်ဆုံးတွင် Stacked Danger Banner ဖြင့် ပြသခြင်း၊ Global Account-level Media Management ဖြင့် မီဒီယာများကို ကလေးတစ်ဦးစီ duplicate လုပ်စရာမလိုဘဲ Single Catalog ထားရှိ၍ Success Rate % ဆန်းစစ်နိုင်ရန် နှင့် မိဘများအတွက် Caregiver Burnout Support ဖြည့်စွက်ပေးရန်။"
    )

    # ---------------------------------------------------------
    # ၄။ Core Features & Architecture (ပါဝင်မည့် အဓိက Feature များ)
    # ---------------------------------------------------------
    add_section_header("၄။ Core Features & Architecture (ပါဝင်မည့် အဓိက Feature များ)")
    add_body_p("စနစ်တစ်ခုလုံးကို အဓိက Components (၂) ခုဖြင့် ဖွဲ့စည်းထားမည် ဖြစ်သည်။")

    # Component A
    add_sub_header("A. Child Companion Dashboard (3D Avatar & Multimodal AI)")
    add_bullet_item(
        "3D Avatar Viewport: ",
        "React Three Fiber ဖြင့် တည်ဆောက်ထားပြီး AI Intent Classification အလိုက် 3D avatar မှ အမူအရာ ကပြလှုပ်ရှားပေးခြင်း။"
    )
    add_bullet_item(
        "Voice Chat Mode (မြန်မာစကားပြော): ",
        "Burmese speech recognition စနစ်နှင့် အသံလှိုင်း Real-time Audio Wave Visualizer။"
    )
    add_bullet_item(
        "Air Drawing Pad (Local MediaPipe): ",
        "100% Offline ဖြင့် /public/mediapipe/hands/ မှ MediaPipe hand-tracking ခေါ်ယူကာ လေထဲတွင် လက်ညှိုးဖြင့် စာလုံးဆွဲနိုင်ခြင်း (လက်ညှိုး ၁ ချောင်းထောင် = စာဆွဲ/Pen Down၊ လက်ဝါးဖြန့် = စာလုံးခြား/Pen Up) နှင့် Groq Vision Llama 3.2 ဖြင့် စာလုံးမှတ်မိ Vision OCR စစ်ဆေးခြင်း။"
    )
    add_bullet_item(
        "De-escalation Mode Takeover (Meltdown Mode): ",
        "ကလေးငယ် စိတ်ဖိစီးချိန်တွင် မျက်နှာပြင်တစ်ခုလုံး Full-screen Takeover ဖြင့် အလိုအလျောက် ပြောင်းလဲကာ အသက်ရှူလေ့ကျင့်ခန်း ပူပေါင်း အသက်ဝင်လှုပ်ရှားပေးခြင်း။"
    )

    # Component B
    add_sub_header("B. Multi-Child Caregiver Portal (Monitoring & Content Management)")
    add_bullet_item(
        "Stacked Priority Alert Banners: ",
        "ကလေးငယ်များ Meltdown Alert ဖြစ်ပေါ်ပါက ထိပ်ဆုံးတွင် အရေးကြီး Danger-colored Alert Banner များ Stack ထပ်၍ ပေါ်လာခြင်း။"
    )
    add_bullet_item(
        "Multi-Child Overview Grid & Trend Dashboard: ",
        "ကလေးတစ်ဦးစီ၏ Anxiety Index (%)၊ လက်ရှိ စိတ်ခံစားမှု၊ 7-Day & 24-Hr Stress Trends၊ Speech Transcripts နှင့် Vision OCR Logs များကို ကြည့်ရှုနိုင်ခြင်း။"
    )
    add_bullet_item(
        "Global Media Management Catalog: ",
        "Account-level Catalog တစ်ခုတည်းတွင် မီဒီယာများ ထားရှိကာ Filter Pills ('အားလုံး', 'Hnin', 'Kaung', 'Su Su')၊ Sensory tags ('တိတ်ဆိတ်', 'အသံကျယ်')၊ Success Rate % များနှင့် ဖွင့်/ပိတ် Checkbox တပ်ဆင်ထားခြင်း။"
    )
    add_bullet_item(
        "Caregiver Burnout Support: ",
        "မိဘများနှင့် အုပ်ထိန်းသူများအတွက် စိတ်အပန်းပြေ Guided Relaxation Music နှင့် Breathing Exercise များ ထည့်သွင်းပေးထားခြင်း။"
    )

    # ---------------------------------------------------------
    # ၅။ Proposed Technology Stack
    # ---------------------------------------------------------
    add_section_header("၅။ Proposed Technology Stack")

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
            run.font.name = 'Pyidaungsu'
            run.font.bold = True
            run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
            run.font.size = Pt(10)

    stack_data = [
        ("Frontend & 3D", "Next.js 14 (App Router), React Three Fiber, Three.js, Tailwind CSS", "Child Dashboard & Caregiver Portal UI, 3D WebGL Avatar Rendering"),
        ("3D Character Assets", "Mixamo GLB Models (avatar.glb, happy_dance.glb, dying.glb)", "3D Avatar Character အမူအရာ လှုပ်ရှားမှုများ ပြသခြင်း"),
        ("Client Perception", "MediaPipe Hands WebAssembly, HTML5 Canvas API", "100% Offline လေထဲတွင် လက်ညှိုးဖြင့် ပုံဆွဲ/စာဆွဲ စနစ် အလုပ်လုပ်ခြင်း"),
        ("Backend Gateway", "Node.js, Express, Socket.io, TypeScript, Prisma ORM", "Real-time WebSocket တိုက်ရိုက် ချိတ်ဆက်ခြင်း၊ Session auth နှင့် Data ရေးသွင်းခြင်း"),
        ("AI / ML Microservice", "Python 3.11, FastAPI, Librosa, NumPy", "အသံ Feature Extraction၊ ML Emotion Scoring နှင့် Intent Classification"),
        ("LLM & Vision AI", "Groq API (llama-3.1-8b-instant, llama-3.2-11b-vision-preview)", "မြန်မာလို စကားပြောဆိုခြင်း နှင့် စာလုံးမှတ်မိ Vision OCR စစ်ဆေးခြင်း"),
        ("Database", "PostgreSQL", "ကလေးများ၏ Profile၊ Routine ဇယားများနှင့် Media Logs များကို သိုလှောင်ခြင်း")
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
                run.font.name = 'Pyidaungsu'
                run.font.size = Pt(9.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # Save to file
    output_path = "/home/hsh/Documents/ME/Autism/Finalized_Project_Proposal_Myanmar.docx"
    doc.save(output_path)
    print(f"Successfully generated Myanmar proposal document at: {output_path}")

if __name__ == "__main__":
    generate_document_myanmar()
