import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { parsePptxLocally } from './officeParser';

describe('parsePptxLocally', () => {
  it('extracts slide numbers, titles, and bullet points from PPTX XML', async () => {
    const zip = new JSZip();
    zip.file(
      'ppt/slides/slide1.xml',
      `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree><p:sp><p:txBody>
          <a:p><a:r><a:t>Neural Networks</a:t></a:r></a:p>
          <a:p><a:r><a:t>Perceptrons and activation functions</a:t></a:r></a:p>
        </p:txBody></p:sp></p:spTree></p:cSld>
      </p:sld>`
    );
    zip.file(
      'ppt/slides/slide2.xml',
      `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree><p:sp><p:txBody>
          <a:p><a:r><a:t>Backpropagation</a:t></a:r></a:p>
          <a:p><a:r><a:t>Chain rule gradients</a:t></a:r></a:p>
        </p:txBody></p:sp></p:spTree></p:cSld>
      </p:sld>`
    );

    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    const result = await parsePptxLocally(buffer);

    expect(result.pageCount).toBe(2);
    expect(result.sections).toHaveLength(2);
    expect(result.sections[0].locationLabel).toBe('Slide 1');
    expect(result.sections[0].heading).toBe('Neural Networks');
    expect(result.sections[1].locationLabel).toBe('Slide 2');
    expect(result.sections[1].text).toContain('Chain rule gradients');
  });
});
