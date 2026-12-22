import type { Editor } from "@tiptap/core";
import type {
  BackstageTab,
  CitationSource,
  CommentRecord,
  DialogName,
  DocMeta,
  DocSettings,
  ExportFormat,
  RecipientData,
  UiState,
} from "./wordTypes";

export interface WordDocState {
  id: string;
  title: string;
  setTitle: (t: string) => void;
  author: string;
  sources: CitationSource[];
  setSources: (s: CitationSource[]) => void;
  comments: Record<string, CommentRecord>;
  setComments: (c: Record<string, CommentRecord>) => void;
  recipients: RecipientData | null;
  setRecipients: (r: RecipientData | null) => void;
  /** null = đang soạn thường; số = đang xem trước bản trộn thư của bản ghi thứ n */
  mergePreviewIndex: number | null;
  setMergePreviewIndex: (n: number | null) => void;
  savedAt: number | null;
  dirty: boolean;
}

export interface WordActions {
  newBlank: () => void;
  newFromTemplate: (templateId: string) => void;
  openFilePicker: () => void;
  save: () => void;
  exportAs: (fmt: ExportFormat) => Promise<void>;
  print: () => void;
  insertImageFile: () => void;
  /** Tải 1 tệp .docx gồm mọi bản ghi người nhận đã trộn (mỗi bản ghi 1 trang) */
  downloadMergedDocx: () => Promise<void>;
  goHome: () => void;
  openBackstage: (tab?: "home" | "new" | "open" | "share" | "info" | "save" | "saveas" | "print" | "export" | "account" | "options") => void;
  /** Gửi một câu lệnh tới trợ lý AI và trả về văn bản kết quả */
  askAi: (instruction: string, content: string) => Promise<string>;
}

export interface BackstageProps {
  tab: BackstageTab;
  setTab: (t: BackstageTab) => void;
  onClose: () => void;
  hasOpenDoc: boolean;
  /** null khi chưa mở tài liệu nào (đang ở màn hình Home) */
  ctx: WordCtx | null;
  docs: DocMeta[];
  onOpenDoc: (id: string) => void;
  onDeleteDoc: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onNewFromTemplate: (templateId: string) => void;
  onOpenFilePicker: () => void;
  onExport: (fmt: ExportFormat) => Promise<void>;
  onPrint: () => void;
  onSave: () => void;
  onCloseDoc: () => void;
  ui: UiState;
  setUi: (patch: Partial<UiState>) => void;
  notify: (message: string) => void;
}

export interface WordCtx {
  editor: Editor;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  ui: UiState;
  setUi: (patch: Partial<UiState>) => void;
  dialog: DialogName | null;
  openDialog: (name: DialogName) => void;
  closeDialog: () => void;
  notify: (message: string) => void;
  doc: WordDocState;
  actions: WordActions;
}
