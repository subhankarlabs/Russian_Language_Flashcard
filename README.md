<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/6f63732c-66cc-49c1-9164-00cdbd28ef77

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


   
# 🇷🇺 Russian SRS Flashcards App

A smart, web-based flashcard application specifically designed for mastering Russian vocabulary. This app integrates language learning principles with a **Spaced Repetition System (SRS)** to optimize long-term memory retention, powered by prompt engineering and structures prototyped in Google AI Studio.

## 🚀 Live Demo
Experience the live application here:  
👉 **[Russian SRS Flashcards Web App](https://russian-srs-flashcards-645721647201.asia-southeast1.run.app/)**

---

## ✨ Features
* **Spaced Repetition System (SRS):** Automatically schedules card reviews based on how well you remember them, maximizing study efficiency.
* **Cyrillic Script Support:** Fully optimized for clean rendering of Russian characters and accents.
* **AI-Assisted Context (Via Gemini):** Leverages Gemini models to provide contextual definitions, pronunciation hints, and natural example sentences.
* **Responsive Web Design:** Clean, distraction-free interface optimized for daily study sessions on both desktop and mobile viewports.

## 🛠️ Built With
* **AI Prototyping:** Google AI Studio (Prompt engineering, model tuning, and core schema structure)
* **Frontend:** HTML5, CSS3, JavaScript (ES6+)
* **Deployment:** Google Cloud Run (Containerized infrastructure for high-availability performance)
* **LLM Engine:** Gemini 2.0 Flash

---

## 🧠 How the SRS Algorithm Works
The application calculates review intervals to trick the human "forgetting curve." 
1. **New Card:** Introduced for immediate study.
2. **Incorrect Answer:** Card is recycled back into the short-term queue until mastered.
3. **Correct Answer:** The system systematically multiplies the next appearance interval (e.g., 1 day -> 3 days -> 7 days), sealing the Russian vocabulary into long-term memory.

---

## 🛠️ Local Development Setup

To run this project locally on your machine, follow these quick steps:

1. **Clone the repository:**
```bash
   git clone [https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git](https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git)
   cd YOUR-REPO-NAME
