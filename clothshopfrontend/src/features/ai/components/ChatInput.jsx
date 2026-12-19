import { ActionIcon, Group, Textarea } from "@mantine/core";

import { Send } from "lucide-react";

const ChatInput = ({ value, onChange, onSend, loading }) => {
  const handleSubmit = () => {
    if (!value.trim() || loading) return;
    onSend();
  };

  return (
    <Group align="flex-end" gap="xs">
      <Textarea
        placeholder="Ask me about products..."
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        autosize
        minRows={1}
        maxRows={4}
        radius="lg"
        style={{ flex: 1 }}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            handleSubmit();
          }
        }}
      />

      <ActionIcon
        size={42}
        radius="lg"
        color="blue"
        variant="filled"
        onClick={handleSubmit}
        loading={loading}
        disabled={!value.trim()}
        aria-label="Send message"
      >
        <Send size={19} />
      </ActionIcon>
    </Group>
  );
};

export default ChatInput;
