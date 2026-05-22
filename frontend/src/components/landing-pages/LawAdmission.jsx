import React, { useState } from "react";
import "./landing.css";

export default function LawAdmission() {
  const [copied, setCopied] = useState(false);

  const phone1 = "+91 992 269 5424";
  const phone2 = "+91 820 803 0557";

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("failed");
    }
  };

  return (
    <div className="container">

      {/* LEFT */}
      <div className="left">
        <div className="flyer-card">
          <img src="/Law-Flayer.jpeg" alt="Law Admission Flyer" />
        </div>
      </div>

      {/* RIGHT */}
      <div className="right">
        <div className="card">

          {/* 🔽 SCROLLABLE CONTENT */}
          <div className="scroll-content">

            <h1>Law Admission Guidance</h1>

            <p>
              Ready to advocate for your future? ⚖️✨ The journey to a top National Law University (NLU) or a prestigious law college requires more than just hard work—it requires the right strategy and timely information. <b>Abhinav Career Scope</b> is here to guide you every step of the way with our exclusive <b>Law Admission WhatsApp Paid Group!</b>
            </p>

            <h3>🏛️ Why Join Our Law Admission Group?</h3>

            <p>
              Stay ahead of the competition with curated, expert-led support designed specifically for law aspirants:
            </p>

            <div className="list-cards">

              <div className="list-card">
                <b>Monthly GK Updates</b>
                <p>
                  Receive curated General Knowledge updates to ensure you stay ahead in your entrance exam preparation.
                </p>
              </div>

              <div className="list-card">
                <b>Personalized NLU Preference List</b>
                <p>
                  Get a tailored list of National Law Universities based on your specific goals and academic profile.
                </p>
              </div>

              <div className="list-card">
                <b>Form-Filling Assistance</b>
                <p>
                  Receive technical guidance and updates on various college applications to ensure error-free submissions.
                </p>
              </div>

              <div className="list-card">
                <b>Cutoff Insights</b>
                <p>
                  Stay informed with the latest cutoff trends for NLUs and other premier law institutions.
                </p>
              </div>

              <div className="list-card">
                <b>General Query Support</b>
                <p>
                  Access expert answers to your questions, along with detailed information on quotas and fee structures.
                </p>
              </div>

            </div><br></br>

            <h3>🎓 Expert Mentorship</h3>

            <p>
              At <b>Abhinav Career Scope</b>, we bridge the gap between your academic potential and professional employability. Led by <b>Reena Bhutada</b>, a National Award-Winning Career Counselor with over <b>18 years of experience</b>, we provide a "Perfect Career Guide" for students in Pune and beyond.
            </p>

            <h3>📞 Connect With Us Today</h3>

            <p>
              Don't navigate the complex legal admission process alone. Join our community for premium updates and expert coaching.
            </p>

            <ul>
              <li><b>Location:</b> Bavdhan, Pune, India</li>
            </ul>

          </div>

          {/* 🔽 STICKY FOOTER */}
          <div className="fixed-bottom">

            <div>
              <h3>WhatsApp / Call</h3>
            </div>

            <div className="phones">
              <button onClick={() => copy(phone1)}>📞 {phone1}</button>
              <button onClick={() => copy(phone2)}>📞 {phone2}</button>
            </div>

            {copied && <div className="copied">Copied!</div>}

            <div className="footer">
              <b>Abhinav Career Scope</b> — Perfect Career Guide
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}