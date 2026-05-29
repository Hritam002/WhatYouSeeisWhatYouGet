import React, { useCallback, useState } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  FORMAT_TEXT_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  $getSelection,
  $isRangeSelection,
  $createParagraphNode,
  SELECTION_CHANGE_COMMAND,
  COMMAND_PRIORITY_LOW,
} from 'lexical';
import {
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
} from '@lexical/list';
import { $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import {
  $createHeadingNode,
  $isHeadingNode,
  HeadingTagType,
} from '@lexical/rich-text';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Link,
  Heading1,
  Heading2,
  Heading3,
  Heading, // for H4
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';

interface ToolbarButtonProps {
  onClick: () => void;
  isActive?: boolean;
  title: string;
  children: React.ReactNode;
}

const ToolbarBtn: React.FC<ToolbarButtonProps> = ({
  onClick,
  isActive,
  title,
  children,
}) => (
  <button
    onClick={onClick}
    title={title}
    className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
      isActive
        ? 'bg-blue-100 text-blue-600'
        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
    }`}
  >
    {children}
  </button>
);

const Divider: React.FC = () => (
  <div className="w-px h-5 bg-slate-200 mx-0.5" />
);

export const RTEToolbar: React.FC = () => {
  const [editor] = useLexicalComposerContext();
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isLink, setIsLink] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  // Update toolbar state on selection change
  React.useEffect(() => {
    return editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          setIsBold(selection.hasFormat('bold'));
          setIsItalic(selection.hasFormat('italic'));
          setIsUnderline(selection.hasFormat('underline'));
          setIsStrikethrough(selection.hasFormat('strikethrough'));

          // Check if current selection is within a link node
          const node = selection.getNodes()[0];
          if (node) {
            const parent = node.getParent();
            setIsLink($isLinkNode(parent) || $isLinkNode(node));
          }
        }
        return false;
      },
      COMMAND_PRIORITY_LOW
    );
  }, [editor]);

  const handleLink = useCallback(() => {
    if (isLink) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
      setShowLinkInput(false);
    } else {
      setShowLinkInput(!showLinkInput);
    }
  }, [editor, isLink, showLinkInput]);

  const handleLinkSubmit = useCallback(() => {
    if (linkUrl) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, linkUrl);
    }
    setShowLinkInput(false);
    setLinkUrl('');
  }, [editor, linkUrl]);

  const handleHeading = useCallback(
    (tag: HeadingTagType) => {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          const node = selection.anchor.getNode();
          const parent = node.getParentOrThrow();

          // Toggle heading - if already this heading type, revert to paragraph
          if ($isHeadingNode(parent) && parent.getTag() === tag) {
            const paragraph = $createParagraphNode();
            parent.replace(paragraph);
            paragraph.select();
          } else {
            const heading = $createHeadingNode(tag);
            parent.replace(heading);
            heading.select();
          }
        }
      });
    },
    [editor]
  );

  return (
    <div
      className="flex items-center gap-0.5 px-1.5 py-1 bg-white border-b border-slate-200 rounded-t-md flex-wrap sticky top-0 z-10"
      onMouseDown={(e) => e.preventDefault()}
    >
      {/* Text formatting */}
      <ToolbarBtn
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
        isActive={isBold}
        title="Bold (Ctrl+B)"
      >
        <Bold size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
        isActive={isItalic}
        title="Italic (Ctrl+I)"
      >
        <Italic size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')
        }
        isActive={isUnderline}
        title="Underline (Ctrl+U)"
      >
        <Underline size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough')
        }
        isActive={isStrikethrough}
        title="Strikethrough"
      >
        <Strikethrough size={14} />
      </ToolbarBtn>

      <Divider />

      {/* Headings */}
      <ToolbarBtn
        onClick={() => handleHeading('h1')}
        title="Heading 1"
      >
        <Heading1 size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => handleHeading('h2')}
        title="Heading 2"
      >
        <Heading2 size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => handleHeading('h3')}
        title="Heading 3"
      >
        <Heading3 size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => handleHeading('h4')}
        title="Heading 4"
      >
        <Heading size={14} />
      </ToolbarBtn>

      <Divider />

      {/* Lists */}
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)
        }
        title="Bullet List"
      >
        <List size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)
        }
        title="Numbered List"
      >
        <ListOrdered size={14} />
      </ToolbarBtn>

      <Divider />

      {/* Alignment */}
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'left')
        }
        title="Align Left"
      >
        <AlignLeft size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'center')
        }
        title="Align Center"
      >
        <AlignCenter size={14} />
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() =>
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'right')
        }
        title="Align Right"
      >
        <AlignRight size={14} />
      </ToolbarBtn>

      <Divider />

      {/* Link */}
      {showLinkInput ? (
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className="px-1.5 py-0.5 text-xs border border-slate-200 rounded w-32 focus:outline-none focus:ring-1 focus:ring-blue-400"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleLinkSubmit();
              if (e.key === 'Escape') setShowLinkInput(false);
            }}
          />
          <button
            onClick={handleLinkSubmit}
            className="px-1.5 py-0.5 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            OK
          </button>
        </div>
      ) : (
        <ToolbarBtn
          onClick={handleLink}
          isActive={isLink}
          title="Link"
        >
          <Link size={14} />
        </ToolbarBtn>
      )}
    </div>
  );
};
