// Runs inside the LibreOffice worker
import { ZetaHelperThread } from './zetaHelper.js'

const zHT = new ZetaHelperThread()
const { zetajs, css, desktop, thrPort } = zHT
const prop = (Name, Value) => new css.beans.PropertyValue({ Name, Value })

thrPort.onmessage = ({ data: { from, to, filter } }) => {
  let doc
  try {
    doc = desktop.loadComponentFromURL('file://' + from, '_blank', 0, [prop('Hidden', true)])
    doc.storeToURL('file://' + to, [prop('Overwrite', true), prop('FilterName', filter)])
    thrPort.postMessage({ cmd: 'done' })
  } catch (e) {
    console.error(zetajs.catchUnoException(e).Message)
    thrPort.postMessage({ cmd: 'failed' })
  } finally {
    doc?.close(false)
  }
}
thrPort.postMessage({ cmd: 'ready' })
