function ChatBubbleButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="chat-launcher" type="button" onClick={onOpen} aria-label="Open Ellen chat">
      <img src="/assets/character_transparent.webp" alt="Ellen" />
      <span>Chat with tiny Ellen</span>
    </button>
  )
} 

export default ChatBubbleButton
