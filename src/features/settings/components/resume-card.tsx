import { Download, ExternalLink, Eye, FileText, RefreshCw, Trash2, X } from "lucide-react"
import { useState } from "react"

import { api } from "@/api"
import type { SiteSettings } from "@/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { PdfUploader } from "@/components/shared/pdf-uploader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useRemoveCv, useUploadCv } from "@/features/settings/hooks"
import { fileNameFromUrl } from "@/utils/file-validation"

export function ResumeCard({ settings }: { settings: SiteSettings }) {
  const upload = useUploadCv()
  const remove = useRemoveCv()
  const [replacing, setReplacing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadName, setUploadName] = useState<string>()

  const fileName = fileNameFromUrl(settings.cv_url) ?? "Resume.pdf"
  const downloadUrl = api.settings.cvDownloadUrl(settings)

  const handleUpload = (file: File) => {
    setUploadName(file.name)
    setProgress(0)
    upload.mutate({ file, onProgress: setProgress }, { onSuccess: () => setReplacing(false) })
  }

  return (
    <Card id="resume" className="scroll-mt-24">
      <CardHeader>
        <CardTitle>Resume</CardTitle>
        <CardDescription>The CV visitors can download from your website.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {settings.cv_url && !replacing && !upload.isPending ? (
          <div className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="group relative flex h-20 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              aria-label="Preview CV"
            >
              <FileText className="size-6 text-muted-foreground group-hover:text-foreground" aria-hidden />
              <span className="rounded bg-destructive px-1 text-[10px] font-semibold text-white">PDF</span>
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-medium" title={fileName}>
                {fileName}
              </p>
              <p className="text-caption text-muted-foreground">PDF document · Available for download on your website</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
                <Eye aria-hidden />
                Preview
              </Button>
              {downloadUrl ? (
                <Button variant="outline" size="sm" asChild>
                  <a href={downloadUrl} download={fileName} target="_blank" rel="noopener noreferrer">
                    <Download aria-hidden />
                    Download
                  </a>
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={() => setReplacing(true)}>
                <RefreshCw aria-hidden />
                Replace
              </Button>
              <Button variant="ghost" size="sm" className="text-destructive-text hover:text-destructive-text" onClick={() => setConfirmRemove(true)}>
                <Trash2 aria-hidden />
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {!settings.cv_url && !upload.isPending ? (
              <div className="flex items-start gap-3 rounded-lg bg-muted/60 px-4 py-3">
                <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div>
                  <p className="text-body font-medium">No CV uploaded</p>
                  <p className="text-meta text-muted-foreground">Upload a PDF so visitors can download your resume from your website.</p>
                </div>
              </div>
            ) : null}
            <PdfUploader
              onSelect={handleUpload}
              uploading={upload.isPending}
              progress={progress}
              fileName={uploadName}
              title={replacing ? "Drag a new CV here or click to browse" : undefined}
            />
            {replacing && !upload.isPending ? (
              <Button variant="ghost" size="sm" onClick={() => setReplacing(false)}>
                <X aria-hidden />
                Keep current CV
              </Button>
            ) : null}
          </div>
        )}
        <p className="text-caption text-muted-foreground">Only upload an approved resume. Avoid sensitive personal details such as your home address or ID numbers.</p>
      </CardContent>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="flex h-[min(90dvh,900px)] flex-col gap-3 p-4 sm:max-w-4xl">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="truncate text-card-title">{fileName}</DialogTitle>
            <DialogDescription>Preview of the CV currently on your website.</DialogDescription>
          </DialogHeader>
          {previewOpen && settings.cv_url ? (
            <iframe src={settings.cv_url} title={`Preview of ${fileName}`} className="min-h-0 w-full flex-1 rounded-lg border bg-muted" />
          ) : null}
          {settings.cv_url ? (
            <Button variant="outline" size="sm" asChild className="self-start">
              <a href={settings.cv_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                Open in new tab
              </a>
            </Button>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove your CV?"
        description="Visitors will no longer be able to download your resume from your website. You can upload a new one at any time."
        confirmLabel="Remove CV"
        destructive
        loading={remove.isPending}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => setConfirmRemove(false) })}
      />
    </Card>
  )
}
