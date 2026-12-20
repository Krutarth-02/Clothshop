import { Avatar, Box, Group, Paper, Text } from "@mantine/core";

import { Bot, User } from "lucide-react";
import ProductCards from "./ProductCards";

const ChatMessage = ({ message }) => {
  const isAssistant = message.role === "assistant";

  return (
    <Group
      align="flex-start"
      justify={isAssistant ? "flex-start" : "flex-end"}
      wrap="nowrap"
      mb="md"
    >
      {isAssistant && (
        <Avatar color="violet" radius="xl">
          <Bot size={20} />
        </Avatar>
      )}

      <Paper
        p="sm"
        radius="lg"
        maw="80%"
        bg={isAssistant ? "gray.1" : "blue.6"}
      >
        <Text
          size="sm"
          c={isAssistant ? "dark" : "white"}
          style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        >
          {message.content}
        </Text>
        {isAssistant && <ProductCards products={message.products} getHref={(p) => `/product/${p.productId}`} />}
      </Paper>

      {!isAssistant && (
        <Avatar color="blue" radius="xl">
          <User size={20} />
        </Avatar>
      )}
    </Group>
  );
};

export default ChatMessage;
