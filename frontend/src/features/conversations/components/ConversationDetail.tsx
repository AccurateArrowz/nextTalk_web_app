import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGetMessagesQuery, useSendMessageMutation } from "@/features/conversations/api/conversations.api";
import { useLazyGetMessageMediaUrlQuery } from "@/features/media/api/media.api";
import { useSendMediaMessage } from "@/features/media/hooks/useSendMediaMessage";
import { getConversationDisplay } from "@/features/conversations/utils/conversation-display";
import { getSocket } from "@/lib/socket/socket-client";
import { Spinner } from "@/components/ui/Spinner";
import { PATHS } from "@/routes/paths";
import { cn } from "@/lib/utils/cn";
import type { Conversation, ConversationMessage, MessageType } from "@/features/conversations/types/conversation.types";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function getMediaLabel(type: MessageType): string {
  switch (type) {
    case "image":
      return "Image";
    case "audio":
      return "Audio";
    case "file":
      return "File";
    case "video":
      return "Video";
    default:
      return "Media";
  }
}

function MessageAttachment({ message, timestamp }: { message: ConversationMessage; timestamp: string }) {
  const [fetchUrl, { data, isFetching, error }] = useLazyGetMessageMediaUrlQuery();
  const [hasRequested, setHasRequested] = useState(false);

  useEffect(() => {
    if (!message.media?.url || hasRequested) return;
    setHasRequested(true);
    fetchUrl({ conversationId: message.conversationId, messageId: message.id });
  }, [message, fetchUrl, hasRequested]);

  if (isFetching) {
    return (
      <div className="flex items-center gap-2 py-2 text-xs opacity-80">
        <Spinner />
        <span>Loading media…</span>
      </div>
    );
  }

  if (error || !data?.readUrl) {
    return <span className="text-xs italic">{getMediaLabel(message.type)} unavailable</span>;
  }

  if (message.type === "image") {
    return (
      <a href={data.readUrl} target="_blank" rel="noopener noreferrer" className="relative block">
        <img
          src={data.readUrl}
          alt={message.media?.altText ?? "Shared image"}
          className="max-h-48 w-full object-cover"
          loading="lazy"
        />
        {!message.content && (
          <span className="absolute bottom-1 right-2 rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-white">
            {timestamp}
          </span>
        )}
      </a>
    );
  }

  if (message.type === "audio") {
    return <audio controls src={data.readUrl} className="max-w-full" />;
  }

  return (
    <a
      href={data.readUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg bg-white/20 px-3 py-2 text-xs font-medium underline-offset-2 hover:underline"
      download
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path
          fillRule="evenodd"
          d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V11.25A.75.75 0 0021 10.5h-4.875a1.875 1.875 0 01-1.875-1.875V3.75a.75.75 0 00-.75-.75H5.625zM12.75 3a.75.75 0 00-.75.75v6.75a.75.75 0 001.5 0V3.75a.75.75 0 00-.75-.75zM5.625 3.75A.75.75 0 006 3h6.75a.75.75 0 01.75.75v6.75a.75.75 0 01-.75.75H6a.75.75 0 01-.75-.75V3.75z"
          clipRule="evenodd"
        />
        <path d="M14.25 3.75h4.5a.75.75 0 00-.022-.177 2.25 2.25 0 00-2.101-2.123L14.25 3.75z" />
      </svg>
      Download {getMediaLabel(message.type)}
    </a>
  );
}

function MessageBubble({ message, isOwn }: { message: ConversationMessage; isOwn: boolean }) {
  const hasMedia = message.type !== "text" && message.media?.url;
  const isImageOnly = message.type === "image" && !message.content;
  const timestamp = formatTime(message.createdAt);

  return (
    <div className={cn("flex w-full", isOwn ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[75%] space-y-1 rounded-2xl text-sm shadow-sm overflow-hidden",
          isOwn ? "rounded-br-none bg-primary text-white" : "rounded-bl-none bg-white text-slate-800"
        )}
      >
        {hasMedia && <MessageAttachment message={message} timestamp={timestamp} />}
        {!isImageOnly && (
          <div className="px-4 py-2">
            {message.content && <p className="whitespace-pre-wrap">{message.content}</p>}
            <span
              className={cn(
                "block text-right text-[10px]",
                isOwn ? "text-white/70" : "text-slate-400"
              )}
            >
              {timestamp}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface ConversationDetailProps {
  conversation: Conversation | undefined;
  currentUserId: string;
}

export function ConversationDetail({ conversation, currentUserId }: ConversationDetailProps) {
  const navigate = useNavigate();
  const conversationId = conversation?.id ?? "";
  const { data, isLoading, isError, refetch } = useGetMessagesQuery(conversationId, { skip: !conversationId });
  const [sendMessage, { isLoading: isSending }] = useSendMessageMutation();
  const { isUploading: isMediaSending, sendMediaMessage } = useSendMediaMessage({
    conversationId,
    onError: (message) => setUploadError(message),
  });
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (data?.messages) {
      setMessages(data.messages.slice().reverse());
    }
  }, [data]);

  useEffect(() => {
    if (!conversationId) return;
    const socket = getSocket();
    if (!socket) return;

    socket.emit("conversation:join", conversationId);

    function handleNewMessage(message: ConversationMessage) {
      if (message.conversationId !== conversationId) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    }

    socket.on("message:new", handleNewMessage);
    return () => {
      socket.off("message:new", handleNewMessage);
    };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isSending || !conversation) return;

    try {
      const sent = await sendMessage({ conversationId: conversation.id, content: text }).unwrap();
      setDraft("");
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    } catch {
      // Error is already surfaced by RTK Query; keep draft so the user can retry.
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>, type: MessageType) {
    const file = e.target.files?.[0];
    if (!file || !conversation || isMediaSending) return;
    setUploadError(null);

    const sent = await sendMediaMessage(file, {
      type,
      contentType: file.type,
      fileName: file.name,
    });

    if (sent) {
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    }

    // reset the input so the same file can be selected again if needed
    e.target.value = "";
  }

  function stopRecording() {
    if (mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current?.stop();
    }
    mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    mediaRecorderRef.current = null;
    setIsRecording(false);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setRecordingDuration(0);
  }

  async function toggleRecording() {
    if (isRecording) {
      stopRecording();
      return;
    }

    setUploadError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      recordingChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(recordingChunksRef.current, { type: "audio/webm" });
        if (blob.size === 0) return;

        const sent = await sendMediaMessage(blob, {
          type: "audio",
          contentType: "audio/webm",
        });

        if (sent) {
          setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch {
      setUploadError("Microphone access denied or unavailable.");
    }
  }

  useEffect(() => {
    return () => {
      if (isRecording) stopRecording();
    };
  }, [isRecording]);

  if (!conversation) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-500">
        Select a conversation to start messaging
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-600">
        <Spinner />
        <span>Loading messages…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-slate-600">
        <p>Couldn&apos;t load messages.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  const { title, avatarUrl, initial } = getConversationDisplay(conversation, currentUserId);
  const isBusy = isSending || isMediaSending || isRecording;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-3">
        <button
          type="button"
          onClick={() => navigate(PATHS.conversations)}
          className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 md:hidden"
          aria-label="Back to conversations"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-5 w-5"
          >
            <path
              fillRule="evenodd"
              d="M11.03 3.97a.75.75 0 0 1 0 1.06L6.81 9.25H20a.75.75 0 0 1 0 1.5H6.81l4.22 4.22a.75.75 0 1 1-1.06 1.06l-5.5-5.5a.75.75 0 0 1 0-1.06l5.5-5.5a.75.75 0 0 1 1.06 0Z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-slate-100 text-sm font-semibold text-slate-600">
          {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">Online</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto bg-secondary p-4">
        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={message.senderId === currentUserId}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {uploadError && (
        <div className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-600">{uploadError}</div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3"
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => handleFileSelect(e, "image")}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => handleFileSelect(e, "file")}
        />

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          disabled={isBusy}
          aria-label="Send image"
          className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path
              fillRule="evenodd"
              d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.03-5.03a.75.75 0 00-1.06 0L3 16.06zm5.03-7.78a2.25 2.25 0 113.182 0 2.25 2.25 0 01-3.182 0z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isBusy}
          aria-label="Send file"
          className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path
              fillRule="evenodd"
              d="M18.97 3.659a2.661 2.661 0 00-3.706 0l-8.5 8.5a4.725 4.725 0 006.68 6.68l8.5-8.5a2.661 2.661 0 00-3.706-3.706l-8.5 8.5a1.4 1.4 0 001.985 1.985l8.5-8.5a.25.25 0 01.354.354l-8.5 8.5a2.9 2.9 0 01-4.1 0 2.9 2.9 0 010-4.1l8.5-8.5a4.161 4.161 0 115.885 5.885l-8.5 8.5a6.325 6.325 0 11-8.945-8.945l9.733-9.732a.75.75 0 011.06 1.061L9.49 6.96a4.825 4.825 0 106.825 6.825l8.5-8.5z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={toggleRecording}
          disabled={isSending || isMediaSending}
          aria-label={isRecording ? "Stop recording" : "Record audio"}
          className={cn(
            "rounded-full p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            isRecording
              ? "animate-pulse bg-red-100 text-red-600 hover:bg-red-200"
              : "text-slate-500 hover:bg-slate-100"
          )}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
            <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.75 6.75 0 01-13.5 0v-1.5A.75.75 0 016 10.5z" />
          </svg>
        </button>

        {isRecording && (
          <span className="min-w-[3rem] text-xs font-medium text-red-600">{recordingDuration}s</span>
        )}

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message"
          disabled={isBusy}
          className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-1 focus:ring-primary disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!draft.trim() || isBusy}
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBusy ? <Spinner /> : "Send"}
        </button>
      </form>
    </div>
  );
}
