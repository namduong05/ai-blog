import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
// import FontFamily from "@tiptap/extension-font-family";
import { useEffect } from "react";
import { MenuBar } from "../forms/MenuBar";

const TipTapEditor = ({ value, onChange }) => {
  const editor = useEditor({
    extensions: [StarterKit, TextStyleKit],
    content: value || "", // Dữ liệu HTML ban đầu (khi Sửa bài viết)
    onUpdate: ({ editor }) => {
      // LẤY THẲNG HTML DẠNG THƯỜNG và đẩy vào React Hook Form
      if (!editor.isDestroyed) {
        onChange(editor.getHTML());
      }
    },
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Nội dung bài viết",
        "aria-multiline": "true",
        // Class của Tailwind để bọc vùng gõ chữ cho đẹp
        class:
          "min-h-64 rounded-b-xl border border-t-0 border-line bg-panel p-4 focus:border-accent",
      },
    },
  });

  // Lắng nghe nếu dữ liệu ban đầu thay đổi (Phục vụ cho trang Sửa khi API trả về chậm)
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    if (value !== undefined && value !== editor.getHTML()) {
      queueMicrotask(() => {
        if (!editor.isDestroyed) {
          editor.commands.setContent(value || "");
        }
      });
    }
  }, [value, editor]);

  if (!editor)
    return (
      <div className="surface p-4 text-muted">
        Đang khởi tạo bộ soạn thảo...
      </div>
    );

  return (
    <div className="w-full">
      {/* THANH CÔNG CỤ (TOOLBAR) */}
      <MenuBar editor={editor} />

      {/* VÙNG NHẬP NỘI DUNG */}
      <EditorContent editor={editor} />
    </div>
  );
};

export default TipTapEditor;
