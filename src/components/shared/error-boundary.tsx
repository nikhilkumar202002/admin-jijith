import { Component, type ErrorInfo, type ReactNode } from "react"

import { ErrorState } from "@/components/shared/error-state"

interface Props {
  children: ReactNode
  /** Changing this value (e.g. the pathname) clears a caught error. */
  resetKey?: string
}

interface State {
  error: Error | null
  resetKey?: string
}

/** Catches render errors in a page so the shell (sidebar/header) stays usable. */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null, resetKey: this.props.resetKey }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey }
    return null
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error("Page crashed:", error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorState
          title="This page couldn't be displayed"
          description="An unexpected error occurred. Try again, or reload the page if the problem continues."
          onRetry={() => this.setState({ error: null })}
        />
      )
    }
    return this.props.children
  }
}
