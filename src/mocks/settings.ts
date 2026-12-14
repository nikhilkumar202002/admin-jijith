/** DEVELOPMENT-ONLY mock Site Settings API. */
import type { SettingsApi } from "@/api/contracts"
import { clone, createObjectUrl, db, releaseObjectUrl } from "@/mocks/db"
import { delay, nowIso, simulateUpload } from "@/mocks/utils"

export const mockSettingsApi: SettingsApi = {
  async get() {
    await delay()
    return clone(db().settings)
  },
  async updateContact(payload) {
    await delay(600)
    const settings = db().settings
    settings.phone = payload.phone.trim()
    settings.email = payload.email.trim()
    settings.updated_at = nowIso()
    return clone(settings)
  },
  async uploadCv(file, options = {}) {
    await simulateUpload(file.size, options.onProgress, options.signal)
    const settings = db().settings
    releaseObjectUrl(settings.cv_url?.split("#")[0])
    // The fragment carries the original filename for display (blob URLs have no meaningful path).
    settings.cv_url = `${createObjectUrl(file)}#${encodeURIComponent(file.name)}`
    settings.updated_at = nowIso()
    return clone(settings)
  },
  async removeCv() {
    await delay(500)
    const settings = db().settings
    releaseObjectUrl(settings.cv_url?.split("#")[0])
    settings.cv_url = null
    settings.updated_at = nowIso()
    return clone(settings)
  },
  cvDownloadUrl(settings) {
    return settings.cv_url
  },
}
