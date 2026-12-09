"""ClauseGuard - Auditor Dashboard.

Streamlit frontend entry point for explainable AI insurance claim auditing,
clause-aware document retrieval, and policy loophole detection.
"""

import html
import os
import re
import streamlit as st
from frontend.api_client import ClauseGuardAPIClient
from frontend.components.header import render_header
from frontend.components.sample_loader import render_sample_case_loader
from frontend.components.upload_search import render_upload_and_search
from frontend.components.report_view import render_report_view
from frontend.components.exhibition_demo import render_exhibition_demo

# Set Streamlit Page Configuration
st.set_page_config(
    page_title="ClauseGuard - Auditor Dashboard",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Custom Styling
st.markdown(
    """
    <style>
    /* Global Styles */
    .block-container {
        padding-top: 1.8rem;
        padding-bottom: 2.5rem;
    }
    /* Metric Card Styling */
    div[data-testid="metric-container"] {
        background-color: #F8FAFC;
        border: 1px solid #E2E8F0;
        border-radius: 10px;
        padding: 12px 16px;
    }
    /* Expander Border */
    div[data-testid="stExpander"] {
        border-radius: 8px;
        border: 1px solid #E2E8F0;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

# Initialize API Client
api_url = os.getenv("CLAUSEGUARD_API_URL", "http://127.0.0.1:8000/api/v1")
api_client = ClauseGuardAPIClient(base_url=api_url)

# Render Top Header
render_header(api_client)

# Live Demo Bar / Quick Launch Panel
st.markdown("---")
col_demo1, col_demo2, col_demo3 = st.columns([2, 2, 1])
with col_demo1:
    if st.button("Preset 1: Insurance Claim Sample", key="preset1"):
        try:
            res = api_client.trigger_claim_analysis(1)
            st.session_state["active_report"] = res
            st.session_state["active_claim_id"] = 1
            st.session_state["active_document_id"] = None
            st.session_state["active_filename"] = "apex_shield_policy.pdf"
            st.session_state["active_document_policy_id"] = 1
            st.session_state["active_document_claim_id"] = 1
            st.session_state["active_doc_selector"] = "__sample_policy__"
            st.success("✅ Sample claim loaded and analysis completed.")
            st.session_state["nav_radio"] = "📑 Audit Report"
            st.session_state["_selected_page"] = "📑 Audit Report"
            st.rerun()
        except Exception as e:
            st.error(f"Failed to run Preset 1: {e}")
with col_demo2:
    if st.button("Preset 2: Rent Agreement Demo", key="preset2"):
        st.session_state["exhibition_demo_preset"] = "Scenario 2"
        st.session_state["nav_radio"] = "🎪 Exhibition Demo"
        st.session_state["_selected_page"] = "🎪 Exhibition Demo"
        st.rerun()
with col_demo3:
    if st.button("Reset Demo State", key="reset_demo"):
        try:
            resp = api_client.reset_demo_state()
            st.success("Demo state reset successfully.")
            # Clear cached session data including active document isolation state
            for k in list(st.session_state.keys()):
                if k.startswith("active_") or k in ("uploaded_documents", "qa_question_text"):
                    del st.session_state[k]
            st.rerun()
        except Exception as e:
            st.error(f"Reset failed: {e}")

# Sidebar Navigation & Active Document Panel
with st.sidebar:
    st.markdown("### 🧭 Navigation")
    selected_page = st.radio(
        "Select Workspace View",
        options=[
            "🏠 Dashboard Overview",
            "📁 Sample Case",
            "📤 Upload & Search",
            "📑 Audit Report",
            "🎪 Exhibition Demo",
            "❓ Ask Uploaded Document",
        ],
        index=0,
        key="nav_radio",
    )
    st.session_state["_selected_page"] = selected_page

    st.markdown("---")
    st.markdown("### 📄 Active Document")
    _sb_fn = st.session_state.get("active_filename")
    _sb_chunks = st.session_state.get("active_document_chunks")
    if _sb_fn:
        chunk_note = f" ({_sb_chunks} chunks)" if _sb_chunks is not None else ""
        st.success(f"**`{_sb_fn}`**{chunk_note}")
    else:
        st.info("No uploaded PDF active (Sample Case default)")

    st.markdown("---")
    # System Environment
    st.markdown("### ⚙️ System Environment")
    st.caption(f"**Backend API:** `{api_client.base_url}`")
    try:
        sys_status = api_client.get_system_status()
        st.caption(f"**Environment:** `{sys_status.get('environment', 'local')}`")
        st.caption(f"**DB Status:** `{sys_status.get('database', {}).get('status', 'unknown')}`")
        st.caption(f"**LLM:** `{sys_status.get('llm_provider', {}).get('status', 'unknown')}`")
    except Exception:
        st.caption("**Backend Status:** `Offline / Unreachable`")

    st.markdown("---")
    st.markdown(
        """
        <div style="font-size: 0.75rem; color: #94A3B8; text-align: center;">
            ClauseGuard v0.1.0 • Wave 4<br/>
            Explainable AI Insurance Intelligence
        </div>
        """,
        unsafe_allow_html=True,
    )

# ------------------------------------------------------------------------------
# PAGE ROUTING
# ------------------------------------------------------------------------------
if selected_page == "🏠 Dashboard Overview":
    st.subheader("📊 System Dashboard & Activity Overview")
    st.markdown(
            """
            ClauseGuard is an explainable AI document intelligence platform that protects insurance providers
            and claimants by automating **cross-document fraud detection**, **clause contradiction analysis**,
            and **policy loophole identification**.
            """
        )

    try:
            status_data = api_client.get_system_status()
            counts = status_data.get("counts", {})
            col1, col2, col3, col4 = st.columns(4)
            col1.metric("Active Policies", counts.get("policies", 0))
            col2.metric("Audited Claims", counts.get("claims", 0))
            col3.metric("Flagged Discrepancies", counts.get("findings", 0))
            col4.metric("Vector Index", "ChromaDB Ready ✓")
    except Exception:
        col1, col2, col3, col4 = st.columns(4)
        col1.metric("Active Policies", "1 (Default)")
        col2.metric("Audited Claims", "1 (Sample)")
        col3.metric("Flagged Discrepancies", "4")
        col4.metric("Vector Index", "ChromaDB (Offline)")

    st.markdown("### ⚡ Quick Actions")
    qa1, qa2, qa3 = st.columns(3)
    with qa1:
        st.markdown(
            """
            <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px;">
                <h4>📁 1-Click Sample Audit</h4>
                <p style="color: #64748B; font-size: 0.88rem;">Load built-in Claim CLM-2026-8801 and run full LangGraph analysis pipeline.</p>
            </div>
            """,
            unsafe_allow_html=True,
        )
        with qa2:
            st.markdown(
                """
                <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px;">
                    <h4>📤 Ingest New Documents</h4>
                    <p style="color: #64748B; font-size: 0.88rem;">Upload itemized hospital invoices, claims, or policy PDFs with OCR support.</p>
                </div>
                """,
                unsafe_allow_html=True,
            )
        with qa3:
            st.markdown(
                """
                <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px;">
                    <h4>🎪 Exhibition Live Demo</h4>
                    <p style="color: #64748B; font-size: 0.88rem;">Interactive showcase for health insurance audit & redacted rent agreements.</p>
                </div>
                """,
                unsafe_allow_html=True,
            )

    st.markdown("<br/>", unsafe_allow_html=True)
    st.markdown("### 🔄 LangGraph Analysis Pipeline Architecture")
    st.markdown(
            """
            ```mermaid
            flowchart LR
                A["Claim & Evidence Retrieval"] --> B["Policy Rule Extraction"]
                B --> C["Reviewer Applicability Gate"]
                C --> D["Analyzer & Calculator"]
                D --> E["Deterministic Recommendation Gate"]
                E --> F["Audit Report & Log Persistence"]
            ```
            """
        )

elif selected_page == "📁 Sample Case":
    render_sample_case_loader(api_client)

elif selected_page == "📤 Upload & Search":
    render_upload_and_search(api_client)

elif selected_page == "📑 Audit Report":
    active_rep = st.session_state.get("active_report")
    if not active_rep and api_client.is_connected():
        # Attempt to auto-fetch latest report for Claim 1
        try:
            active_rep = api_client.get_latest_claim_analysis(1)
            st.session_state["active_report"] = active_rep
        except Exception:
            pass
    render_report_view(active_rep)

elif selected_page == "🎪 Exhibition Demo":
    render_exhibition_demo(api_client)

elif selected_page == "❓ Ask Uploaded Document":
    st.subheader("❓ Ask Uploaded Document")
    st.caption(
        "Questions are answered strictly from the selected Active Document's indexed chunks — "
        "never mixing uploaded PDFs with the sample health policy."
    )

    # ── Active Document Selector & Banner ────────────────────────────────────
    uploaded_docs = st.session_state.get("uploaded_documents", {})
    doc_options: dict = {}
    for k, meta in uploaded_docs.items():
        doc_options[k] = meta
    # Always allow explicit selection of the built-in Sample Policy
    doc_options["__sample_policy__"] = {
        "label": "📁 Sample Case Policy: apex_shield_policy.pdf (Policy #1)",
        "claim_document_id": None,
        "filename": "apex_shield_policy.pdf",
        "total_chunks": None,
        "policy_id": 1,
        "claim_id": None,
        "document_type": "policy_document",
    }

    option_keys = list(doc_options.keys())
    default_key = st.session_state.get("active_doc_selector")
    if default_key not in doc_options:
        # Match current active_filename if set (e.g. from sample loader)
        cur_fn = st.session_state.get("active_filename")
        cur_doc_id = st.session_state.get("active_document_id")
        matched_key = None
        for k, meta in doc_options.items():
            if cur_fn and meta.get("filename") == cur_fn and meta.get("claim_document_id") == cur_doc_id:
                matched_key = k
                break
        default_key = matched_key or option_keys[0]

    selected_key = st.selectbox(
        "Active Document",
        options=option_keys,
        index=option_keys.index(default_key),
        format_func=lambda k: doc_options[k]["label"],
        key="qa_active_doc_selectbox",
    )

    # Sync active document in session_state from selector
    selected_meta = doc_options[selected_key]
    st.session_state["active_doc_selector"] = selected_key
    st.session_state["active_document_id"] = selected_meta.get("claim_document_id")
    st.session_state["active_filename"] = selected_meta.get("filename")
    if selected_meta.get("total_chunks") is not None:
        st.session_state["active_document_chunks"] = selected_meta.get("total_chunks")
    st.session_state["active_document_policy_id"] = selected_meta.get("policy_id")
    st.session_state["active_document_claim_id"] = selected_meta.get("claim_id")

    active_doc_id = selected_meta.get("claim_document_id")
    active_filename = selected_meta.get("filename")
    active_chunks = selected_meta.get("total_chunks")
    active_policy_id = selected_meta.get("policy_id")
    active_claim_id = selected_meta.get("claim_id")

    chunk_display = f"{active_chunks} chunks" if active_chunks is not None else "Sample Case"
    st.success(
        f"📄 **Active Document:** `{active_filename}` &nbsp;|&nbsp; "
        f"**Chunks:** {chunk_display} &nbsp;|&nbsp; "
        f"**Document ID:** {active_doc_id if active_doc_id is not None else '—'}"
    )

    st.markdown("---")

    # ── Manual Scope Override (advanced) ─────────────────────────────────────
    with st.expander("🔧 Override Document Scope (advanced)", expanded=False):
        st.caption("Leave blank to use the Active Document selected above.")
        col1, col2 = st.columns(2)
        with col1:
            override_doc_id = st.text_input("Claim Document ID (override)", value="")
            override_policy = st.text_input("Policy ID (override)", value="")
        with col2:
            override_filename = st.text_input("Filename (override)", value="")
            override_claim = st.text_input("Claim ID (override)", value="")

    has_manual_override = any([
        override_doc_id.strip().isdigit(),
        bool(override_filename.strip()),
        override_policy.strip().isdigit(),
        override_claim.strip().isdigit(),
    ])

    if has_manual_override:
        eff_doc_id = int(override_doc_id.strip()) if override_doc_id.strip().isdigit() else None
        eff_filename = override_filename.strip() or None
        eff_policy = int(override_policy.strip()) if override_policy.strip().isdigit() else None
        eff_claim = int(override_claim.strip()) if override_claim.strip().isdigit() else None
    else:
        # Strict single-document scope: use claim_document_id and/or filename
        eff_doc_id = active_doc_id
        eff_filename = active_filename
        eff_policy = None if (active_filename or active_doc_id is not None) else active_policy_id
        eff_claim = None if (active_filename or active_doc_id is not None) else active_claim_id

    # ── Sample Questions ─────────────────────────────────────────────────────
    SAMPLE_QUESTIONS = [
        "What is the monthly rent and security deposit?",
        "What is the notice period or termination clause?",
        "What exclusions or restrictions apply?",
        "What is the coverage limit or deductible?",
        "What are the renewal or extension conditions?",
    ]
    st.markdown("**Quick sample questions:**")
    sq_cols = st.columns(len(SAMPLE_QUESTIONS))
    if "qa_question_text" not in st.session_state:
        st.session_state["qa_question_text"] = ""
    for i, sq in enumerate(SAMPLE_QUESTIONS):
        with sq_cols[i]:
            if st.button(sq[:28] + "…", key=f"sq_{i}", help=sq):
                st.session_state["qa_question_text"] = sq

    top_k = st.number_input("Chunks to retrieve (top-k)", min_value=1, max_value=15, value=4)
    question = st.text_area(
        "Your Question",
        value=st.session_state.get("qa_question_text", ""),
        placeholder="e.g., What is the monthly rent, security deposit, notice period, or deductible?",
        height=100,
        key="qa_question_input",
    )

    if st.button("🔍 Ask Document", type="primary"):
        if not question.strip():
            st.warning("Please enter a question first.")
        else:
            with st.spinner(f"Searching `{eff_filename or 'selected document'}` and generating grounded answer…"):
                try:
                    data = api_client.ask_document(
                        question=question.strip(),
                        top_k=int(top_k),
                        policy_id=eff_policy,
                        claim_id=eff_claim,
                        claim_document_id=eff_doc_id,
                        filename=eff_filename,
                    )

                    grounded = data.get("grounded", False)
                    citations = data.get("citations") or data.get("sources") or []

                    if not grounded or not citations:
                        st.warning(data.get("answer", "No indexed chunks found for the selected document."))
                    else:
                        model_used = data.get("model_used") or "unknown"
                        fallback_used = data.get("fallback_used", False)
                        st.markdown("### 📝 Grounded Answer")
                        badge_col1, badge_col2 = st.columns([2, 2])
                        badge_col1.caption(f"🤖 **Model:** `{model_used}`")
                        badge_col2.caption(
                            f"🔄 **Fallback used:** `{'Yes' if fallback_used else 'No'}`"
                        )
                        st.markdown(data.get("answer", ""))

                        st.markdown("### 📚 Cited Chunks")
                        for i, src in enumerate(citations, 1):
                            fn = src.get("filename") or eff_filename or "Unknown file"
                            ref = src.get("clause_or_section_ref") or f"Page {src.get('page_number', 1)}"
                            page_num = src.get("page_number", 1)
                            score = src.get("similarity_score")
                            score_str = f"{score:.3f}" if score is not None else "—"
                            with st.expander(
                                f"[{i}] 📄 {fn} · 🔖 {ref} · p. {page_num} · Score: {score_str}",
                                expanded=(i == 1),
                            ):
                                st.markdown(
                                    f"<span style='background:#E0F2FE;color:#0369A1;padding:2px 8px;border-radius:12px;font-size:0.8rem;'>"
                                    f"Clause: {html.escape(str(ref))}</span> &nbsp; "
                                    f"<span style='background:#F1F5F9;color:#334155;padding:2px 8px;border-radius:12px;font-size:0.8rem;'>"
                                    f"Page {page_num}</span>",
                                    unsafe_allow_html=True,
                                )
                                chunk_text = src.get("text", "")
                                safe_text = html.escape(chunk_text)
                                terms = src.get("highlight_terms") or [
                                    t for t in re.findall(r"[a-zA-Z0-9]{3,}", question.lower())
                                ]
                                for term in sorted(set(terms), key=len, reverse=True):
                                    if len(term) >= 3:
                                        safe_text = re.sub(
                                            rf"(?i)\b({re.escape(term)})\b",
                                            r"<mark>\1</mark>",
                                            safe_text,
                                        )
                                st.markdown(
                                    f"<div style='margin-top:8px;line-height:1.55;white-space:pre-wrap;'>{safe_text}</div>",
                                    unsafe_allow_html=True,
                                )
                                st.caption(
                                    f"Chunk ID: {src.get('chunk_id')} · "
                                    f"Type: {src.get('document_type', '—')}"
                                )
                except Exception as exc:
                    st.error(f"Q&A request failed: {exc}")

