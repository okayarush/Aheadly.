import React from 'react';

class GlobalErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        // You can also log the error to an error reporting service
        console.error("GlobalErrorBoundary caught an error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div role="alert" style={{ padding: '18vh 28px 28px', background: '#FCF8F3', color: '#14110F', fontFamily: "Inter, system-ui, sans-serif", height: '100vh', overflow: 'auto' }}>
                    <h1 style={{ fontSize: 'clamp(36px, 6vw, 80px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.95, margin: 0 }}>This page stopped working</h1>
                    <p style={{ fontSize: 17, lineHeight: 1.5, margin: '18px 0 26px' }}>Reload to try again. Entries saved in this browser are kept.</p>
                    <button type="button" onClick={() => window.location.reload()} style={{ background: '#FE9106', color: '#14110F', border: 0, minHeight: 48, padding: '12px 22px', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>Reload the page</button>
                    <details style={{ whiteSpace: 'pre-wrap', marginTop: 32, fontSize: 14 }}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Technical detail</summary>
                        {this.state.error && this.state.error.toString()}
                        {this.state.errorInfo && this.state.errorInfo.componentStack}
                    </details>
                </div>
            );
        }

        return this.props.children;
    }
}

export default GlobalErrorBoundary;
