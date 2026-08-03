import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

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

    # Styles Setup
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Pyidaungsu'
    normal_style.font.size = Pt(11)
    normal_style.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

    # TITLE
    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_title = title_p.add_run("သုတေသန အဆိုပြုလွှာ (THESIS & PROJECT PROPOSAL)")
    run_title.font.name = 'Pyidaungsu'
    run_title.font.size = Pt(22)
    run_title.font.bold = True
    run_title.font.color.rgb = RGBColor(0x09, 0x57, 0xD0) # Brand Blue

    # SUBTITLE
    sub_p = doc.add_paragraph()
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_p.paragraph_format.space_after = Pt(24)
    run_sub = sub_p.add_run("Personalized Context-Aware Recommendation, De-escalation and Interactive 3D Avatar System for Autism Support Companions\n(Autism အထောက်အကူပြု Virtual Companion နှင့် Caregiver Portal စနစ်)")
    run_sub.font.name = 'Pyidaungsu'
    run_sub.font.size = Pt(12)
    run_sub.font.bold = True
    run_sub.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    def add_heading_1(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(16)
        h.paragraph_format.space_after = Pt(6)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Pyidaungsu'
        run.font.size = Pt(15)
        run.font.bold = True
        run.font.color.rgb = RGBColor(0x09, 0x57, 0xD0)
        return h

    def add_heading_2(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(12)
        h.paragraph_format.space_after = Pt(4)
        h.paragraph_format.keep_with_next = True
        run = h.add_run(text)
        run.font.name = 'Pyidaungsu'
        run.font.size = Pt(13)
        run.font.bold = True
        run.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
        return h

    def add_body(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.line_spacing = 1.15
        run = p.add_run(text)
        run.font.name = 'Pyidaungsu'
        return p

    def add_bullet(bold_prefix, text):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(4)
        run_b = p.add_run(bold_prefix)
        run_b.font.name = 'Pyidaungsu'
        run_b.bold = True
        run_b.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
        run_t = p.add_run(text)
        run_t.font.name = 'Pyidaungsu'
        return p

    # ၁။ နိဒါန်းနှင့် ပြဿနာနောက်ခံ
    add_heading_1("၁။ နိဒါန်းနှင့် ပြဿနာနောက်ခံ (Introduction & Problem Statement)")
    add_body(
        "Autism Spectrum Disorder (ASD) ရှိသော ကလေးငယ်များသည် ပတ်ဝန်းကျင်မှ အသံ၊ အလင်းနှင့် စိတ်ဖိစီးမှုများကြောင့် စိတ်လှုပ်ရှားခြင်း၊ စိုးရိမ်ပူပန်ခြင်းနှင့် စိတ်အထိခိုက်လွယ်ခြင်း (Meltdowns & Anxiety) များကို နေ့စဉ် ကြုံတွေ့ရလေ့ရှိပါသည်။"
    )
    add_body(
        "ထိုသို့ဖြစ်ပေါ်ချိန်တွင် ကလေးငယ်အား စိတ်ငြိမ်းအေးစေရန်အတွက် မီဒီယာများ (သီချင်း၊ ဗီဒီယို၊ အသက်ရှူလေ့ကျင့်ခန်းများ) ဖြင့် ကူညီပေးနိုင်သော်လည်း လက်ရှိအသုံးပြုနေသော application အများစုသည် ကလေးတိုင်းအတွက် ပုံသေ (one-size-fits-all) သာ စီစဉ်ထားလေ့ရှိပါသည်။ Autism ကလေးငယ်တစ်ဦးစီ၏ အာရုံခံစားနိုင်စွမ်း (Sensory sensitivity) နှင့် နှစ်သက်မှုများမှာ မတူညီကြသည့်အတွက် အချို့သော သီချင်း/ဗီဒီယိုများသည် အခြားကလေးအတွက် ပိုမို စိတ်အနှောင့်အယှက် ဖြစ်စေနိုင်ပါသည်။"
    )
    add_body(
        "ထို့ပြင် မိဘများနှင့် အုပ်ထိန်းသူများအနေဖြင့် ကလေးတစ်ဦးထက်ပို၍ စောင့်ရှောက်နေရပါက Multi-Child Monitoring နှင့် Meltdown Alert များကို အချိန်နှင့်တပြေးညီ ကြည့်ရှုနိုင်ရန် လိုအပ်ပါသည်။ ထို့ကြောင့် ဤသုတေသနတွင် ကလေး၏ အသံ၊ လေထဲတွင် ပုံဆွဲလက်ဟန် (Voice & Air Drawing Gestures)၊ Non-verbal ကလေးများအတွက် Text Input၊ 3D Avatar Action Engine၊ Decayed Thompson Sampling Engine နှင့် Multi-Child Caregiver Portal (Global Content & Stacked Meltdown Alerts) များကို ပေါင်းစပ်ထားသော စနစ်တစ်ခု တည်ဆောက်ရန် ရည်ရွယ်ပါသည်။"
    )

    # ၂။ သုတေသန၏ အဓိက ရည်ရွယ်ချက်များ
    add_heading_1("၂။ သုတေသန၏ အဓိက ရည်ရွယ်ချက်များ (Research Objectives)")
    add_bullet("၁။ Curated Therapeutic Catalog & Sensory Filtering: ", "Autism ကလေးငယ်များအတွက် သင့်လျော်ပြီး စိတ်ချရသော မီဒီယာစာရင်း တည်ဆောက်ကာ ကလေး၏ sensory settings အလိုက် မသင့်လျော်သည့် မီဒီယာများကို အလိုအလျောက် စစ်ထုတ်ပေးမည့် Logic ပြုလုပ်ရန်။")
    add_bullet("၂။ Dynamic Learning (Thompson Sampling with Exponential Decay): ", "ကလေးငယ်၏ စိတ်ငြိမ်သွားမှု အောင်မြင်သည့် အကြိမ်ရေနှင့် အချိန်ကြာလာသည်နှင့်အမျှ ပြောင်းလဲလာသော စိတ်ဝင်စားမှုများကို အလိုအလျောက် သင်ယူပြီး ပိုမို တိကျစွာ အကြံပြုပေးနိုင်မည့် Recommendation Engine တည်ဆောက်ရန်။")
    add_bullet("၃။ Interactive 3D Avatar Action Engine (3D အမူအရာ တုံ့ပြန်မှုစနစ်): ", "User က ရိုက်ထည့်လိုက်သော သို့မဟုတ် ပြောလိုက်သော စကားလုံး/အမိန့်များ (ဥပမာ- 'သေစမ်း/သေပြပါ' -> dying.glb၊ 'ပျော်တယ်' -> happy_dance.glb၊ 'အသက်ရှူမယ်' -> breathing.glb) အလိုက် 3D Character Avatar မှ အချိန်နှင့်တပြေးညီ အမူအရာများ လှုပ်ရှားပြသပေးနိုင်သည့် စနစ် တည်ဆောက်ရန်။")
    add_bullet("၄။ Child UI Architecture v3: ", "Non-verbal ကလေးများအတွက် Text Input စနစ်၊ Dimmed Sidebar အပြင်အဆင်၊ ပုံသေ တည်နေရာ Predictable Navigations များနှင့် ကလေးငယ်၏ Autonomy ကို လေးစားသော 'ဆက်လုပ်မယ် / ပြီးပြီ' Implicit Feedback စနစ် ထည့်သွင်းရန်။")
    add_bullet("၅။ Multi-Child Caregiver Portal v3: ", "Active Meltdown Alert များကို ထိပ်ဆုံးတွင် Stacked Danger Banner ဖြင့် ပြသခြင်း၊ Global Account-level Media Management ဖြင့် မီဒီယာများကို ကလေးတစ်ဦးစီ duplicate လုပ်စရာမလိုဘဲ Single Catalog ထားရှိ၍ Filter Pills ဖြင့် Success Rate % ဆန်းစစ်နိုင်ခြင်း၊ မိဘများအတွက် Caregiver Burnout Support ဖြည့်စွက်ပေးခြင်း။")

    # ၃။ စနစ်၏ တည်ဆောက်ပုံနှင့် UI FLOW
    add_heading_1("၃။ စနစ်၏ တည်ဆောက်ပုံနှင့် Module မော်ဂျူးများ (System Architecture)")
    
    add_heading_2("၃.၁ Child Dashboard & Multimodal Perception")
    add_bullet("3D Avatar Viewport: ", "React Three Fiber ဖြင့် တည်ဆောက်ထားပြီး AI Intent Classification အလိုက် 3D avatar မှ အမူအရာ ကပြလှုပ်ရှားပေးခြင်း။")
    add_bullet("Voice Chat Mode (မြန်မာစကားပြော): ", "Burmese speech recognition စနစ်နှင့် အသံလှိုင်း Real-time Audio Wave Visualizer။")
    add_bullet("Air Drawing Pad (Local MediaPipe): ", "100% Offline ဖြင့် /public/mediapipe/hands/ မှ MediaPipe hand-tracking ခေါ်ယူကာ လေထဲတွင် လက်ညှိုးဖြင့် စာလုံးဆွဲနိုင်ခြင်း (လက်ညှိုး ၁ ချောင်းထောင် = စာဆွဲ/Pen Down၊ လက်ဝါးဖြန့် = စာလုံးခြား/Pen Up) နှင့် Groq Vision Llama 3.2 ဖြင့် စာလုံးမှတ်မိ စစ်ဆေးခြင်း။")
    add_bullet("De-escalation Mode Takeover (Meltdown Mode): ", "ကလေးငယ် စိတ်ဖိစီးချိန်တွင် မျက်နှာပြင်တစ်ခုလုံး Full-screen Takeover ဖြင့် အလိုအလျောက် ပြောင်းလဲကာ အသက်ရှူလေ့ကျင့်ခန်း ပူပေါင်း အသက်ဝင်လှုပ်ရှားပေးခြင်း။")

    add_heading_2("၃.၂ Multi-Child Caregiver Portal v3")
    add_bullet("Stacked Priority Alert Banners: ", "ကလေးငယ်များ Meltdown Alert ဖြစ်ပေါ်ပါက ထိပ်ဆုံးတွင် အရေးကြီး Danger-colored Alert Banner များ Stack ထပ်၍ ပေါ်လာခြင်း။")
    add_bullet("Multi-Child Overview Grid: ", "ကလေးတစ်ဦးစီ၏ Anxiety Index (%)၊ လက်ရှိ စိတ်ခံစားမှု နှင့် Sensitivity များကို Compact Metric Card များဖြင့် ပြသခြင်း။")
    add_bullet("Per-Child Detail Dashboard: ", "Overview | 7-Day & 24-Hr Stress Trends | Speech & Vision OCR Logs ဟူ၍ Tab ၃ ခုဖြင့် အသေးစိတ် ကြည့်ရှုနိုင်ခြင်း။")
    add_bullet("Global Media Management Catalog: ", "Account-level Catalog တစ်ခုတည်းတွင် မီဒီယာများ ထားရှိကာ Filter Pills ('အားလုံး', 'Hnin', 'Kaung', 'Su Su')၊ Sensory tags ('တိတ်ဆိတ်', 'အသံကျယ်')၊ Success Rate % များနှင့် ဖွင့်/ပိတ် Checkbox တပ်ဆင်ထားခြင်း။")
    add_bullet("Caregiver Burnout Support: ", "မိဘများနှင့် အုပ်ထိန်းသူများအတွက် စိတ်အပန်းပြေ Guided Relaxation Music နှင့် Breathing Exercise များ ထည့်သွင်းပေးထားခြင်း။")

    # ၄။ နည်းပညာ သုံးစွဲမှု (TECHNOLOGY STACK)
    add_heading_1("၄။ နည်းပညာ အသုံးပြုမှုဇယား (Technology Stack Table)")

    table = doc.add_table(rows=1, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    hdr_cells = table.rows[0].cells
    headers = ["စနစ် အလွှာ (Layer)", "အသုံးပြုထားသော နည်းပညာများ (Technology)", "အဓိက လုပ်ဆောင်ချက် (Purpose)"]
    widths = [Inches(1.8), Inches(2.5), Inches(2.2)]

    for i, title in enumerate(headers):
        hdr_cells[i].text = title
        set_cell_background(hdr_cells[i], "0957D0")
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
        ("Frontend & 3D", "Next.js 14 (App Router), React, Three.js, React Three Fiber, Tailwind CSS", "Child Dashboard & Caregiver Portal UI, 3D WebGL Avatar Rendering"),
        ("3D Assets", "Mixamo GLB Models (avatar.glb, happy_dance.glb, dying.glb)", "3D Avatar Character အမူအရာ လှုပ်ရှားမှုများ ပြသခြင်း"),
        ("Client Perception", "MediaPipe Hands WebAssembly, HTML5 Canvas API", "100% Offline လေထဲတွင် လက်ညှိုးဖြင့် ပုံဆွဲ/စာဆွဲ စနစ် အလုပ်လုပ်ခြင်း"),
        ("Backend Gateway", "Node.js, Express, Socket.io, TypeScript, Prisma ORM", "Real-time WebSocket တိုက်ရိုက် ချိတ်ဆက်ခြင်း၊ Session auth နှင့် Data ရေးသွင်းခြင်း"),
        ("AI / ML Microservice", "Python 3.11, FastAPI, Librosa, NumPy", "အသံ Feature Extraction၊ ML Emotion Scoring နှင့် Intent Classification"),
        ("LLM & Vision AI", "Groq API (llama-3.1-8b-instant, llama-3.2-11b-vision-preview)", "မြန်မာလို စကားပြောဆိုခြင်း နှင့် စာလုံးမှတ်မိ Vision OCR စစ်ဆေးခြင်း"),
        ("Database", "PostgreSQL", "ကလေးများ၏ Profile၊ Routine ဇယားများနှင့် Media Logs များကို သိုလှောင်ခြင်း")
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
                run.font.name = 'Pyidaungsu'
                run.font.size = Pt(9.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # ၅။ သုတေသန စာတမ်း အခန်းကဏ္ဍများ
    add_heading_1("၅။ သုတေသန စာတမ်း အခန်းကဏ္ဍများ (Thesis Chapters Outline)")
    add_bullet("Chapter 1: Introduction — ", "နိဒါန်း၊ ပြဿနာနောက်ခံ၊ 3D Companion Vision၊ Multi-Child Caregiver Scope။")
    add_bullet("Chapter 2: Literature Review — ", "ASD Sensory Processing၊ Predictable UI/UX for Neurodivergence၊ Caregiver Burnout in Special Needs Parenting၊ Multi-Armed Bandits။")
    add_bullet("Chapter 3: System Design & Methodology — ", "Full UI Architecture v3၊ Stacked Alert Hierarchy၊ Global Media Management Logic၊ Sensory Filtering နှင့် Decayed Thompson Sampling။")
    add_bullet("Chapter 4: Implementation & Evaluation — ", "3D Render FPS၊ Speech/Gesture/Text Perception၊ Caregiver Multi-Child Alert Latency နှင့် Thompson Sampling Convergence Accuracy။")
    add_bullet("Chapter 5: Conclusion & Future Work — ", "Ethical Guidelines၊ Caregiver Safety Net Evaluation နှင့် ရှေ့ဆက်လုပ်ဆောင်မည့် လုပ်ငန်းစဉ်များ။")

    # Save to file
    output_path = "/home/hsh/Documents/ME/Autism/Finalized_Project_Proposal_Myanmar.docx"
    doc.save(output_path)
    print(f"Successfully generated Myanmar proposal document at: {output_path}")

if __name__ == "__main__":
    generate_document_myanmar()
