import { useEditorState } from "@tiptap/react";
import {
  Bold, Italic, Strikethrough, Code, List, ListOrdered, Quote, CodeXml,
  Minus, CornerDownLeft, Undo2, Redo2, Eraser, Pilcrow,
} from "lucide-react";
import { menuBarSelector } from "../../store/menuBarStore.js";

const headingLevels = [1, 2, 3, 4, 5, 6];

const groups = [
  {
    label: "Định dạng chữ",
    commands: [
      { label: "Đậm", icon: Bold, name: "toggleBold", active: "isBold", enabled: "canBold" },
      { label: "Nghiêng", icon: Italic, name: "toggleItalic", active: "isItalic", enabled: "canItalic" },
      { label: "Gạch ngang", icon: Strikethrough, name: "toggleStrike", active: "isStrike", enabled: "canStrike" },
      { label: "Mã trong dòng", icon: Code, name: "toggleCode", active: "isCode", enabled: "canCode" },
    ],
  },
  {
    label: "Cấu trúc nội dung",
    commands: [
      { label: "Danh sách", icon: List, name: "toggleBulletList", active: "isBulletList" },
      { label: "Danh sách số", icon: ListOrdered, name: "toggleOrderedList", active: "isOrderedList" },
      { label: "Trích dẫn", icon: Quote, name: "toggleBlockquote", active: "isBlockquote" },
      { label: "Khối mã", icon: CodeXml, name: "toggleCodeBlock", active: "isCodeBlock" },
      { label: "Đường phân cách", icon: Minus, name: "setHorizontalRule" },
      { label: "Xuống dòng", icon: CornerDownLeft, name: "setHardBreak" },
    ],
  },
  {
    label: "Lịch sử và định dạng",
    commands: [
      { label: "Hoàn tác", icon: Undo2, name: "undo", enabled: "canUndo" },
      { label: "Làm lại", icon: Redo2, name: "redo", enabled: "canRedo" },
      { label: "Xóa kiểu chữ", icon: Eraser, name: "unsetAllMarks", enabled: "canClearMarks" },
      { label: "Về đoạn văn", icon: Pilcrow, name: "clearNodes" },
    ],
  },
];

export const MenuBar = ({ editor }) => {
  const editorState = useEditorState({ editor, selector: menuBarSelector });
  if (!editorState) return null;

  const heading = headingLevels.find((level) => editorState[`isHeading${level}`]);
  const blockType = heading ?? (editorState.isParagraph ? "paragraph" : "");

  function setBlockType(event) {
    const value = event.target.value;
    const chain = editor.chain().focus();
    if (value === "paragraph") chain.setParagraph().run();
    else chain.setHeading({ level: Number(value) }).run();
  }

  return (
    <div className="editor-toolbar" role="group" aria-label="Công cụ soạn thảo">
      <select className="editor-command w-fit" aria-label="Kiểu đoạn văn" value={blockType} onChange={setBlockType}>
        <option value="" disabled>Kiểu đoạn văn</option>
        <option value="paragraph">Đoạn văn</option>
        {headingLevels.map((level) => <option key={level} value={level}>Tiêu đề {level}</option>)}
      </select>
      {groups.map(({ label, commands }) => (
        <div key={label} className="editor-command-group" role="group" aria-label={label}>
          {commands.map(({ label, icon: Icon, name, active, enabled }) => (
            <button
              key={name}
              type="button"
              className="editor-command"
              onClick={() => editor.chain().focus()[name]().run()}
              aria-pressed={active ? editorState[active] : undefined}
              disabled={enabled ? !editorState[enabled] : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
};
