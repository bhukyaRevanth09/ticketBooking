import { Component } from "react";
import SomethingWentWrong from "./NotFound";

// Catches render/lifecycle errors in child components so the user
// never sees a blank white screen.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Log for yourself only; never show this to the user.
    console.error("Caught by ErrorBoundary:", error, info.componentStack);
    // Optional: send to your backend / Sentry here.
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return <SomethingWentWrong error={this.state.error} onRetry={this.reset} />;
    }
    return this.props.children;
  }
}

