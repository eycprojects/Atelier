export default function CupGuide() {
  return (
    <details className="cup-guide" id="cup-guide">
      <summary>See how it works</summary>
      <div className="guide-body">
        <ol>
          <li>On the tablet, open <strong>Settings → Cup collection → Create with AI</strong> and connect your phone. Scan the QR code and keep Atelier open. Both devices need an internet connection.</li>
          <li>On this phone, tap <strong>Copy AI prompt</strong>. In your AI chat, attach a clear photo of your cup, paste the prompt and add any known measurements.</li>
          <li>Download the cup JSON that your AI creates. Return to this page, tap <strong>Choose JSON file</strong> and select it, or paste the cup JSON into the text box.</li>
          <li>Tap <strong>Send to tablet</strong>. Review the model on the tablet, rotate it to inspect the shape, then tap <strong>Add &amp; use cup</strong> to save it.</li>
        </ol>
      </div>
    </details>
  );
}
