"""Serve the About Me website (index.html + style.css + script.js) on Streamlit."""
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

HERE = Path(__file__).parent

st.set_page_config(
    page_title="Sreevenkat Aditya Simisetty",
    page_icon="🚀",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Hide Streamlit's own header, footer and padding so the site fills the window.
st.markdown(
    """
    <style>
      header[data-testid="stHeader"], footer, #MainMenu,
      [data-testid="stToolbar"], [data-testid="stDecoration"] { display: none !important; }
      .block-container, [data-testid="stMainBlockContainer"] {
        padding: 0 !important; max-width: 100% !important;
      }
      [data-testid="stAppViewContainer"], .main { overflow: hidden; }
      iframe { display: block; height: 100vh !important; width: 100%; border: 0; }
      [data-testid="stVerticalBlock"] { gap: 0 !important; }
    </style>
    """,
    unsafe_allow_html=True,
)

html = (HERE / "index.html").read_text(encoding="utf-8")
css = (HERE / "style.css").read_text(encoding="utf-8")
js = (HERE / "script.js").read_text(encoding="utf-8")

# Inline the stylesheet and script, since the iframe can't load local files.
html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
html = html.replace('<script src="script.js"></script>', f"<script>{js}</script>")
# Photos and video load from the public GitHub repo through the jsDelivr CDN,
# since the page runs inside a frame that can't read files from this folder.
# The long code is the last commit that had the media files, since the repo is code only now.
# This stops working if the repo is made private or its history is erased.
MEDIA_CDN = "https://cdn.jsdelivr.net/gh/Sreevenkat28/about-me@c270f4fd7e00317a86f73c0a638520aedebc5260/media/"
html = html.replace('"media/', f'"{MEDIA_CDN}')

components.html(html, height=900, scrolling=True)
