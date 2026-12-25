import { Component } from "react";
import { Button, Paper, Text } from "@mantine/core";

// Keeps one failing module from blanking the whole portal.
export default class ModuleErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("Module crashed:", error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Paper withBorder radius="lg" p="xl" ta="center">
      <Text fw={600}>This page ran into a problem</Text>
      <Text size="sm" c="dimmed" mt={4}>The rest of the portal still works. Try again, or pick another page from the menu.</Text>
      <Button mt="md" variant="light" onClick={() => this.setState({ failed: false })}>Try again</Button>
    </Paper>;
  }
}
