"use client";

import { FileDown, Mail, Search, SkipBack, SkipForward, Text, List, CheckCircle, Play, Send, Eraser, Highlighter, Eye } from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RCol, RGroup, RIcon, RSmall } from "../wdUi";

export interface MailingsRibbonProps {
  editor: Editor | null;
  onMailMerge: () => void;
}

/** Tab ThÆ° tÃ­n: Create, Start Mail Merge, Write & Insert Fields, Preview Results, Finish. */
export function MailingsRibbon({ editor, onMailMerge }: MailingsRibbonProps) {
  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Create" ariaLabel="Create">
        <RCol>
          <RIcon icon={FileDown} title="Envelopes" onClick={() => window.alert("Envelopes: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={FileDown} title="Labels" onClick={() => window.alert("Labels: há»— trá»£ má»Ÿ rá»™ng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Start Mail Merge" ariaLabel="Start Mail Merge">
        <RCol>
          <RIcon icon={Mail} title="Start Mail Merge" onClick={onMailMerge} />
          <RIcon icon={Search} title="Select Recipients" onClick={onMailMerge} />
          <RIcon icon={List} title="Edit Recipient List" onClick={onMailMerge} />
        </RCol>
      </RGroup>

      <RGroup label="Write & Insert Fields" ariaLabel="Write & Insert Fields">
        <RCol>
          <RSmall icon={Highlighter} label="Highlight Merge Fields" onClick={() => window.alert("Highlight Merge Fields: há»— trá»£.")} />
          <RSmall icon={Text} label="Address Block" onClick={() => window.alert("Address Block: nháº­p/ chá»n (má»Ÿ rá»™ng).")} />
          <RSmall icon={Text} label="Greeting Line" onClick={() => window.alert("Greeting Line: má»Ÿ rá»™ng.")} />
          <RSmall icon={Text} label="Insert Merge Field" onClick={() => window.alert("Insert Merge Field: chá»n trÆ°á»ng (má»Ÿ rá»™ng).")} />
          <RSmall icon={List} label="Rules" onClick={() => window.alert("Rules: náº¿u/khÃ´ng (má»Ÿ rá»™ng).")} />
          <RSmall icon={List} label="Match Fields" onClick={() => window.alert("Match Fields: má»Ÿ rá»™ng.")} />
          <RSmall icon={FileDown} label="Update Labels" onClick={() => window.alert("Update Labels: má»Ÿ rá»™ng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Preview Results" ariaLabel="Preview Results">
        <RCol>
          <RSmall icon={Eye} label="Preview Results" onClick={() => window.alert("Preview Results: xem trÆ°á»›c (má»Ÿ rá»™ng).")} />
          <div className="flex items-center gap-0.5">
            <RSmall icon={SkipBack} label="|â—€" onClick={() => window.alert("Báº£n ghi Ä‘áº§u (má»Ÿ rá»™ng).")} />
            <RSmall icon={SkipBack} label="â—€" onClick={() => window.alert("TrÆ°á»›c (má»Ÿ rá»™ng).")} />
            <RSmall icon={Text} label="â„–" onClick={() => window.alert("Nháº­p sá»‘ báº£n (má»Ÿ rá»™ng).")} />
            <RSmall icon={SkipForward} label="â–¶" onClick={() => window.alert("Sau (má»Ÿ rá»™ng).")} />
            <RSmall icon={SkipForward} label="â–¶|" onClick={() => window.alert("Báº£n ghi cuá»‘i (má»Ÿ rá»™ng).")} />
          </div>
          <RSmall icon={Search} label="Find Recipient" onClick={() => window.alert("Find Recipient: tÃ¬m ngÆ°á»i nháº­n (má»Ÿ rá»™ng).")} />
          <RSmall icon={CheckCircle} label="Check for Errors" onClick={() => window.alert("Check for Errors: kiá»ƒm tra lá»—i (má»Ÿ rá»™ng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Finish" ariaLabel="Finish">
        <RCol>
          <RSmall icon={Play} label="Preview & Finish" onClick={onMailMerge} />
          <RSmall icon={Send} label="Finish & Merge" onClick={onMailMerge} />
          <RSmall icon={Eraser} label="Edit Individual Documents" onClick={() => window.alert("Xuáº¥t tá»«ng báº£n (má»Ÿ rá»™ng).")} />
        </RCol>
      </RGroup>
    </div>
  );
}

