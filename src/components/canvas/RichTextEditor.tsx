import React, { useCallback, useEffect, useRef } from 'react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { ListNode, ListItemNode } from '@lexical/list';
import { LinkNode, AutoLinkNode } from '@lexical/link';
import {
  BLUR_COMMAND,
  COMMAND_PRIORITY_LOW,
  KEY_ESCAPE_COMMAND,
  $getRoot,
  LexicalEditor,
} from 'lexical';
import { RTEToolbar } from './RTEToolbar';

interface RichTextEditorProps {
  nodeId: string;
  initialContent: string;
  onSave: (html: string) => void;
  onClose: () => void;
}

const theme = {
  text: {
    bold: 'rte-bold',
    italic: 'rte-italic',
    underline: 'rte-underline',
    strikethrough: 'rte-strikethrough',
  },
  heading: {
    h1: 'rte-h1',
    h2: 'rte-h2',
    h3: 'rte-h3',
    h4: 'rte-h4',
  },
  list: {
    ul: 'rte-ul',
    ol: 'rte-ol',
    listitem: 'rte-li',
  },
  link: 'rte-link',
  paragraph: 'rte-p',
};

function onError(error: Error) {
  console.error('Lexical error:', error);
}

interface SavePluginProps {
  onSave: (html: string) => void;
  onClose: () => void;
}

const SavePlugin: React.FC<SavePluginProps> = ({ onSave, onClose }) => {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand(
      BLUR_COMMAND,
      () => {
        editor.read(() => {
          const html = $generateHtmlFromNodes(editor, null);
          onSave(html);
        });
        onClose();
        return false;
      },
      COMMAND_PRIORITY_LOW
    );
  }, [editor, onSave, onClose]);

  useEffect(() => {
    return editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      () => {
        onClose();
        return true;
      },
      COMMAND_PRIORITY_LOW
    );
  }, [editor, onClose]);

  return null;
};

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  nodeId,
  initialContent,
  onSave,
  onClose,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);

  const handleEditorReady = useCallback(
    (editor: LexicalEditor) => {
      // Set initial content
      editor.update(() => {
        const parser = new DOMParser();
        const dom = parser.parseFromString(initialContent || '<p></p>', 'text/html');
        const nodes = $generateNodesFromDOM(editor, dom.body);

        $getRoot().clear();
        for (const node of nodes) {
          $getRoot().append(node);
        }
      });
    },
    [initialContent]
  );

  const initialConfig = {
    namespace: `rte-${nodeId}`,
    theme,
    nodes: [
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
      AutoLinkNode,
    ],
    onError,
  };

  return (
    <div
      ref={editorRef}
      className="rte-container"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <LexicalComposer initialConfig={initialConfig}>
        <RTEToolbar />
        <HistoryPlugin />
        <ListPlugin />
        <LinkPlugin />
        <RichTextPlugin
          contentEditable={
            <ContentEditable className="rte-content-editable outline-none px-2 py-1 min-h-[40px]" />
          }
          placeholder={<div className="rte-placeholder">Type here...</div>}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <EditorReadyPlugin onReady={handleEditorReady} />
        <SavePlugin onSave={onSave} onClose={onClose} />
      </LexicalComposer>
    </div>
  );
};

const EditorReadyPlugin: React.FC<{
  onReady: (editor: LexicalEditor) => void;
}> = ({ onReady }) => {
  const [editor] = useLexicalComposerContext();
  const calledRef = useRef(false);

  useEffect(() => {
    if (!calledRef.current) {
      calledRef.current = true;
      onReady(editor);
    }
  }, [editor, onReady]);

  return null;
};
