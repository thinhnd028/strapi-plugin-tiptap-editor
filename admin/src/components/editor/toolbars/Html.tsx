import { Popover, Typography } from "@strapi/design-system";
import { forwardRef, useCallback, useState } from "react";
import styled from "styled-components";
import { CodeXml } from "../icons";
import { useEditorContext } from "../partials/EditorProvider";
import ToolbarButton, { ToolbarButtonProps } from "../partials/ToolbarButton";
import { ButtonRow, FormGroup, Label, SmallButton } from "./Iframe";

const HtmlIcon = styled(CodeXml)`
  width: 20px;
  height: 20px;
`;

const PopoverContent = styled(Popover.Content)`
  width: 100%;
  min-width: 420px;
  padding: 12px;
`;

const HtmlTextarea = styled.textarea`
  border: 1px solid ${(props) => props.theme.colors.neutral200};
  border-radius: 4px;
  padding: 8px;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.5;
  width: 100%;
  min-height: 200px;
  resize: vertical;
  color: ${(props) => props.theme.colors.neutral800};
  background-color: ${(props) => props.theme.colors.neutral0};
  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary500};
  }
`;

/**
 * Parses the code in an inert document and drops iframes that are not http(s),
 * since the editor renders iframes live (e.g. `src="javascript:..."`).
 * Other unsupported tags are dropped by the editor schema on insert.
 */
const prepareHtml = (html: string): string => {
  const { body } = new DOMParser().parseFromString(html, "text/html");

  body.querySelectorAll("iframe").forEach((iframe) => {
    let protocol = "";
    try {
      protocol = new URL(iframe.getAttribute("src") ?? "", window.location.href).protocol;
    } catch {
      // Invalid URL: removed below
    }
    if (protocol !== "https:" && protocol !== "http:") iframe.remove();
  });

  return body.innerHTML.trim();
};

export const HtmlToolbar = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  ({ className, onClick, children, ...props }, ref) => {
    const { editor } = useEditorContext();
    const [open, setOpen] = useState(false);
    const [html, setHtml] = useState("");
    const [error, setError] = useState("");

    const onInsertHtml = useCallback(() => {
      if (!editor?.isEditable) return;

      const content = prepareHtml(html);
      if (!content) {
        setError("Please enter valid HTML code");
        return;
      }

      const before = editor.state.doc;
      editor
        .chain()
        .focus()
        .insertContent(content, { parseOptions: { preserveWhitespace: false } })
        .run();

      if (editor.state.doc.eq(before)) {
        setError("This HTML has no content supported by the editor");
        return;
      }

      setOpen(false);
      setHtml("");
      setError("");
    }, [editor, html]);

    return (
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger>
          <ToolbarButton
            tooltip="Insert HTML"
            aria-label="Insert HTML"
            disabled={!editor?.isEditable}
            {...props}
            ref={ref}
          >
            <HtmlIcon />
          </ToolbarButton>
        </Popover.Trigger>

        <PopoverContent align="start" side="bottom">
          <FormGroup>
            <Label>HTML code</Label>
            <HtmlTextarea
              aria-label="HTML code"
              placeholder={"<h2>Title</h2>\n<p>Content...</p>"}
              spellCheck={false}
              value={html}
              onChange={(e) => {
                setHtml(e.target.value);
                if (error) setError("");
              }}
              style={{ borderColor: error ? "#d02b20" : undefined }}
            />
            {error && (
              <Typography variant="pi" textColor="danger600">
                {error}
              </Typography>
            )}
            <Typography variant="pi" textColor="neutral600">
              Inserted at the cursor. Tags and styles this editor does not support are removed.
            </Typography>
          </FormGroup>

          <ButtonRow>
            <SmallButton type="button" onClick={() => setOpen(false)}>
              Cancel
            </SmallButton>
            <SmallButton type="button" variant="primary" onClick={onInsertHtml}>
              Insert
            </SmallButton>
          </ButtonRow>
        </PopoverContent>
      </Popover.Root>
    );
  },
);

HtmlToolbar.displayName = "HtmlToolbar";
