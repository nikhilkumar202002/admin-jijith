import { Download, ExternalLink, FileText, RefreshCw, Trash2, X } from "lucide-react"
import { useState } from "react"

import { settingsApi } from "@/api/settings.api"
import type { SiteSettings } from "@/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { PdfUploader } from "@/components/shared/pdf-uploader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useRemoveCv, useUploadCv } from "@/features/settings/hooks"

export function ResumeCard({ settings }: { settings: SiteSettings }) {
  const upload = useUploadCv()
  const remove = useRemoveCv()
  const [replacing, setReplacing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadName, setUploadName] = useState<string>()

  // The API exposes no original file name (stored names are random), so none is shown.
  // Preview opens the stored PDF in a new tab; Download uses the public endpoint,
  // which answers with Content-Disposition: attachment and the configured file name.
  const previewUrl = settings.cv_url
  const downloadUrl = settingsApi.cvDownloadUrl()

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
            <a
              href={previewUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex h-20 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              aria-label="Preview CV (opens in a new tab)"
            >
              <FileText className="size-6 text-muted-foreground group-hover:text-foreground" aria-hidden />
              <span className="rounded bg-destructive px-1 text-[10px] font-semibold text-white">PDF</span>
            </a>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-medium">Current CV</p>
              <p className="text-caption text-muted-foreground">PDF document · Available for download on your website</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <a href={previewUrl ?? undefined} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden />
                  Preview
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={downloadUrl} rel="noopener noreferrer">
                  <Download aria-hidden />
                  Download
                </a>
              </Button>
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
            {replacing && settings.cv_url && upload.isError ? (
              <p className="text-meta text-muted-foreground">Your current CV is still live on your website.</p>
            ) : null}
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
