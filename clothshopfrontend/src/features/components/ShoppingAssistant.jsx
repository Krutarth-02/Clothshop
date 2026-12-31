import { useEffect, useRef, useState } from "react";

import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Title,
} from "@mantine/core";

import { AlertCircle, MessageCircle, RefreshCw, X } from "lucide-react";

import { useChatWithAssistantMutation } from "../../redux/auth/aiApi";

import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import AssistantHistory from "./AssistantHistory";

const initialMessage = {
  role: "assistant",
  content:
    "Hello! 👋 I'm your AI Shopping Assistant. Tell me what you're looking for, and I'll help you find the right products.",
};

const ShoppingAssistant = ({ onClose }) => {
  const [messages, setMessages] = useState([initialMessage]);

  const [input, setInput] = useState("");

  const [conversationId, setConversationId] = useState(null);

  const viewport = useRef(null);

  const [chatWithAssistant, { isLoading, error }] =
    useChatWithAssistantMutation();

  useEffect(() => {
    viewport.current?.scrollTo({
      top: viewport.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  const handleSend = async () => {
    const message = input.trim();

    if (!message || isLoading) return;

    const history = messages
      .filter((item) => ["user", "assistant"].includes(item.role))
      .map(({ role, content }) => ({
        role,
        content,
      }));

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: message,
      },
    ]);

    setInput("");

    try {
      const response = await chatWithAssistant({
        message,
        history,
        conversationId,
      }).unwrap();

      if (response.data.conversationId) setConversationId(response.data.conversationId);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.reply,
          products: response.data.products || [],
        },
      ]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: "Sorry, I couldn't process your request. Please try again.",
        },
      ]);
    }
  };

  const handleReset = () => {
    if (isLoading) return;

    setMessages([initialMessage]);
    setInput("");
    setConversationId(null);
  };

  const openConversation = (conversation) => {
    setMessages([initialMessage, ...(conversation.messages || []).flatMap((m) => (m.role ? [{ role: m.role, content: m.content, ...(m.products?.length ? { products: m.products } : {}) }] : [{ role: "user", content: m.you }, { role: "assistant", content: m.ai, ...(m.products?.length ? { products: m.products } : {}) }]))]);
    setConversationId(conversation._id);
    setInput("");
  };

  return (
    <Paper
      shadow="xl"
      radius="lg"
      withBorder
      w="100%"
      maw={420}
      h={600}
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Group justify="space-between" p="md" bg="sky.6" c="white">
        <Group gap="xs">
          <MessageCircle size={25} />

          <Box>
            <Title order={5} c="white">
              AI Shopping Assistant
            </Title>

            <Text size="xs" c="white">
              Find your perfect product
            </Text>
          </Box>
        </Group>

        <Group gap="xs">
          <AssistantHistory assistant="shopping" activeId={conversationId} onOpen={openConversation} onDeleted={(id) => { if (id === conversationId) handleReset(); }} triggerProps={{ variant: "subtle", color: "white" }} />

          <ActionIcon
            variant="subtle"
            color="white"
            onClick={handleReset}
            disabled={isLoading}
            aria-label="Reset conversation"
          >
            <RefreshCw size={19} />
          </ActionIcon>

          {onClose && (
            <ActionIcon
              variant="subtle"
              color="white"
              onClick={onClose}
              aria-label="Close assistant"
            >
              <X size={19} />
            </ActionIcon>
          )}
        </Group>
      </Group>

      <Divider />

      {/* Messages */}
      <ScrollArea style={{ flex: 1 }} viewportRef={viewport} p="md">
        <Stack gap="xs">
          {messages.map((message, index) => (
            <ChatMessage key={index} message={message} />
          ))}

          {isLoading && (
            <Group gap="xs">
              <Loader size="sm" color="sky" />

              <Text size="xs" c="dimmed">
                AI is thinking...
              </Text>
            </Group>
          )}

          {error && (
            <Alert
              color="red"
              icon={<AlertCircle size={18} />}
              title="Connection issue"
            >
              Please check your connection and try again.
            </Alert>
          )}
        </Stack>
      </ScrollArea>

      <Divider />

      {/* Input */}
      <Box p="md">
        <ChatInput
          value={input}
          onChange={setInput}
          onSend={handleSend}
          loading={isLoading}
        />

        <Text size="xs" c="dimmed" ta="center" mt="xs">
          AI responses may occasionally be inaccurate.
        </Text>
      </Box>
    </Paper>
  );
};

export default ShoppingAssistant;
