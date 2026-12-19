import { useState } from "react";
import { ActionIcon, Box, Transition } from "@mantine/core";

import { MessageCircle } from "lucide-react";

import ShoppingAssistant from "./ShoppingAssistant";

function AIChatWidget() {
  const [opened, setOpened] = useState(false);

  return (
    <Box
      style={{
        position: "fixed",
        right: 24,
        bottom: 24,
        zIndex: 1000,
      }}
    >
      {opened && (
        <Box mb="md">
          <ShoppingAssistant onClose={() => setOpened(false)} />
        </Box>
      )}

      <Box ta="right">
        <ActionIcon
          size={55}
          radius="xl"
          color="blue"
          variant="filled"
          onClick={() => setOpened((value) => !value)}
        >
          <MessageCircle size={28} />
        </ActionIcon>
      </Box>
    </Box>
  );
}

export default AIChatWidget;
