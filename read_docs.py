import docx
import sys

def read_docx(path, outpath):
    try:
        doc = docx.Document(path)
        fullText = []
        for para in doc.paragraphs:
            fullText.append(para.text)
        with open(outpath, 'w', encoding='utf-8') as f:
            f.write('\n'.join(fullText))
        print(f"Saved {path} to {outpath}")
    except Exception as e:
        print(f"Error reading {path}: {e}")

if __name__ == '__main__':
    read_docx(r"C:\Users\iT LOGIX\Downloads\Briefly_Frontend_Specification.docx", "frontend.txt")
    read_docx(r"C:\Users\iT LOGIX\Downloads\Briefly_Backend_Specification.docx", "backend.txt")
