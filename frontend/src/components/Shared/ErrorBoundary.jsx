import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("VasuDev error:", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, color: "#e8e8f0" }}>
          <h2 className="font-head">Something went sideways.</h2>
          <p style={{ color: "#aaa" }}>
            VasuDev hit an error rendering this view. Try refreshing the page.
          </p>
          <pre style={{ color: "#666", fontSize: 12, marginTop: 12 }}>
            {String(this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
