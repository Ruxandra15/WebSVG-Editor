export class SvgEditor {
  
  #svgns = "http://www.w3.org/2000/svg";
  #svg;
  selectedEl = null;
  #dragActive = false;
  #dragOffsetX = 0;
  #dragOffsetY = 0;
  #historyList = [];
  #maxValueHistory = 20;
  justDragged = false; 
  #finishedPaths = [];
  #finishedControlsHandles = [];
  #activePathElement = null;
  #pathCoordinates = [];
  #controlHandles = [];

  constructor(domElement) {
    this.#createSVG();
    domElement.appendChild(this.#svg);
  }

  #saveAction(actionType, element, data) {
    if (this.#historyList.length >= this.#maxValueHistory) {
      this.#historyList.shift();
    }
    this.#historyList.push({ actionType, element, data });
  }

  #autoSave() {
    const svgData = new XMLSerializer().serializeToString(this.#svg);
    localStorage.setItem("savedDrawing", svgData);
  }

  getSVG() {
    return this.#svg;
  }

  hasActivePath() {
    return this.#activePathElement !== null;
  }
 

  startPath(x, y) {
    this.#pathCoordinates = [[x, y]];
    this.#activePathElement = document.createElementNS(this.#svgns, "path");
    this.#activePathElement.setAttribute("d", `M${x} ${y}`);
    this.#activePathElement.setAttribute("stroke", "black");
    this.#activePathElement.setAttribute("fill", "none");
    this.#svg.appendChild(this.#activePathElement);
    this.#createDraggablePoint(x, y, 0);
  }

  addPointToCurrentPath(x, y) {
    if (!this.#activePathElement) return;
    this.#pathCoordinates.push([x, y]);
    this.#updatePath();
    this.#createDraggablePoint(x, y, this.#pathCoordinates.length - 1);
  }

  endPathEditing() {
    if (this.#activePathElement) {
      this.#finishedPaths.push(this.#activePathElement);
      this.#finishedControlsHandles = [...this.#controlHandles];
      this.#autoSave();
    }
    this.#activePathElement = null;
    this.#pathCoordinates = [];
    this.#controlHandles = [];
  }

  
  #updatePath() {
    if (!this.#activePathElement) return;
    let new_d = "";
    for (let i = 0; i < this.#pathCoordinates.length; i++) {
      const p = this.#pathCoordinates[i];
      if (i === 0) {
        new_d += `M${p[0]} ${p[1]}`;
      } else {
        new_d += `L${p[0]} ${p[1]}`;
      }
    }
    this.#activePathElement.setAttribute("d", new_d);
  }

 
  #createDraggablePoint(x, y, index) {
    const controlPoint = document.createElementNS(this.#svgns, "circle");
    controlPoint.setAttribute("cx", x);
    controlPoint.setAttribute("cy", y);
    controlPoint.setAttribute("r", 5);
    controlPoint.setAttribute("fill", "green");
    controlPoint.style.cursor = "pointer";
    this.#svg.appendChild(controlPoint);

    controlPoint.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      this.selectedEl = controlPoint;
      this.#dragActive = true;
      this.#dragOffsetX = e.offsetX - x;
      this.#dragOffsetY = e.offsetY - y;

    });

    this.#controlHandles.push({ controlPoint, index });
  }

  
  #enablePointDragging() {
    this.#svg.addEventListener("mousemove", (e) => {
      if (!this.#dragActive || !this.selectedEl) return;

      const pointObj = this.#controlHandles.find(
        (h) => h.controlPoint === this.selectedEl
      );
      if (!pointObj) return;

     
      const new_x = e.offsetX - this.#dragOffsetX;
      const new_y = e.offsetY - this.#dragOffsetY;
      
      this.selectedEl.setAttribute("cx", new_x);
      this.selectedEl.setAttribute("cy", new_y);

      this.#pathCoordinates[pointObj.index] = [new_x, new_y];
      this.#updatePath();
      this.#autoSave();
    });

    window.addEventListener("mouseup", () => {
      
      if (this.#dragActive && this.selectedEl && this.selectedEl.tagName === "circle") {
        this.justDragged = true;
      }
      this.#dragActive = false;

      if (this.selectedEl && this.selectedEl.tagName === "circle") {
        this.selectedEl = null;
      }
    });
  }

  addRect(x, y, width, height, fill, stroke_width) {
    const rect = document.createElementNS(this.#svgns, "rect");
    rect.setAttribute("x", x);
    rect.setAttribute("y", y);
    rect.setAttribute("width", width);
    rect.setAttribute("height", height);
    rect.setAttribute("fill", fill);
    rect.setAttribute("stroke", "black");
    rect.setAttribute("stroke-width", stroke_width);
    this.#svg.appendChild(rect);
    this.#selectEvent(rect);
    this.#enableDrag(rect);
    this.#saveAction("add", rect, null);
    this.#autoSave();
  }

  addEllipse(cx, cy, rx, ry, fill, stroke_width) {
    const ellipse = document.createElementNS(this.#svgns, "ellipse");
    ellipse.setAttribute("cx", cx);
    ellipse.setAttribute("cy", cy);
    ellipse.setAttribute("rx", rx);
    ellipse.setAttribute("ry", ry);
    ellipse.setAttribute("fill", fill);
    ellipse.setAttribute("stroke", "black");
    ellipse.setAttribute("stroke-width", stroke_width);
    this.#svg.appendChild(ellipse);
    this.#selectEvent(ellipse);
    this.#enableDrag(ellipse);
    this.#saveAction("add", ellipse, null);
    this.#autoSave();
  }

  addLine(x1, y1, x2, y2, stroke_width, color) {
    const Line = document.createElementNS(this.#svgns, "line");
    Line.setAttribute("x1", x1);
    Line.setAttribute("y1", y1);
    Line.setAttribute("x2", x2);
    Line.setAttribute("y2", y2);
    Line.setAttribute("stroke", color);
    Line.setAttribute("stroke-width", stroke_width);
    this.#svg.appendChild(Line);
    this.#selectEvent(Line);
    this.#enableDrag(Line);
    this.#saveAction("add", Line, null);
    this.#autoSave();
  }

  #selectEvent(element) {
    this.#enableDrag(element);
  }

  modifyElement(color, strokeWidth) {
    const oldData = {};
    for (const attribute of this.selectedEl.attributes) {
      oldData[attribute.name] = attribute.value;
    }
    if (this.selectedEl) {
      if (this.selectedEl.tagName === "line") {
        this.selectedEl.setAttribute("stroke", color);
      } else {
        this.selectedEl.setAttribute("fill", color);
        this.selectedEl.setAttribute("stroke", "black");
      }
      
      this.selectedEl.setAttribute("stroke-width", strokeWidth);
      this.#saveAction("modify", this.selectedEl, oldData);
      this.#autoSave();
    }
  }

  deleteElement() {
    if (this.selectedEl) {
      
      const copyEl = this.selectedEl.cloneNode(true);
      this.#saveAction("delete", copyEl, null);
      this.#svg.removeChild(this.selectedEl);
      this.selectedEl = null;
      this.#autoSave();
    }
  }

  #enableDrag(element) {
    element.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      if (this.selectedEl && this.selectedEl !== element) {
       
        this.selectedEl.setAttribute("stroke", "black");
        this.selectedEl.setAttribute("opacity", "1");
        this.selectedEl.removeAttribute("stroke-dasharray");
      }

      
      this.selectedEl = element;
      this.selectedEl.setAttribute("stroke", "red");
      this.selectedEl.setAttribute("opacity", "0.8");
      this.selectedEl.setAttribute("stroke-dasharray", "5 5");
      this.#dragActive = true;
     
      const oldData = {};
      for (const attribute of element.attributes) {
        oldData[attribute.name] = attribute.value;
      }
      this.#saveAction("move", element, oldData);
      
      if (element.tagName === "rect") {
        this.#dragOffsetX = e.offsetX - parseFloat(element.getAttribute("x"));
        this.#dragOffsetY = e.offsetY - parseFloat(element.getAttribute("y"));
        
      } else if (element.tagName === "ellipse") {
        this.#dragOffsetX = e.offsetX - parseFloat(element.getAttribute("cx"));
        this.#dragOffsetY = e.offsetY - parseFloat(element.getAttribute("cy"));
      } else if (element.tagName === "line") {
       
        this.#dragOffsetX = e.offsetX;
        this.#dragOffsetY = e.offsetY;
      }
    });

    this.#svg.addEventListener("mousemove", (e) => {
      if (!this.#dragActive || !this.selectedEl) return;

      const svgWidth = this.#svg.clientWidth;
      const svgHeight = this.#svg.clientHeight;

      if (this.selectedEl.tagName === "rect") {
       
        let newX = e.offsetX - this.#dragOffsetX;
        let newY = e.offsetY - this.#dragOffsetY;
        const width = parseFloat(this.selectedEl.getAttribute("width"));
        const height = parseFloat(this.selectedEl.getAttribute("height"));

        
        if (newX < 0) newX = 0;
        if (newX + width > svgWidth) newX = svgWidth - width;
        if (newY < 0) newY = 0;
        if (newY + height > svgHeight) newY = svgHeight - height;

        this.selectedEl.setAttribute("x", newX);
        this.selectedEl.setAttribute("y", newY);
      } else if (this.selectedEl.tagName === "ellipse") {
        let newCX = e.offsetX - this.#dragOffsetX;
        let newCY = e.offsetY - this.#dragOffsetY;
        const rx = parseFloat(this.selectedEl.getAttribute("rx"));
        const ry = parseFloat(this.selectedEl.getAttribute("ry"));

        if (newCX < rx) newCX = rx;
       
        if (newCX + rx > svgWidth) newCX = svgWidth - rx;

        if (newCY < ry) newCY = ry;
        if (newCY + ry > svgHeight) newCY = svgHeight - ry;

        this.selectedEl.setAttribute("cx", newCX);
        this.selectedEl.setAttribute("cy", newCY);
      } else if (this.selectedEl.tagName === "line") {
        let dx = e.offsetX - this.#dragOffsetX;
        let dy = e.offsetY - this.#dragOffsetY;

        const currentX1 = parseFloat(this.selectedEl.getAttribute("x1"));
        const currentY1 = parseFloat(this.selectedEl.getAttribute("y1"));
        const currentX2 = parseFloat(this.selectedEl.getAttribute("x2"));
        const currentY2 = parseFloat(this.selectedEl.getAttribute("y2"));

        let nextX1 = currentX1 + dx;
        let nextX2 = currentX2 + dx;
        let nextY1 = currentY1 + dy;
        let nextY2 = currentY2 + dy;

        if (nextX1 < 0 || nextX2 < 0) {
          const minX = Math.min(currentX1, currentX2);
          dx = -minX;
         
        } else if (nextX1 > svgWidth || nextX2 > svgWidth) {
          const maxX = Math.max(currentX1, currentX2);
          dx = svgWidth - maxX;
        }

        if (nextY1 < 0 || nextY2 < 0) {
          const minY = Math.min(currentY1, currentY2);
          dy = -minY;
        } else if (nextY1 > svgHeight || nextY2 > svgHeight) {
          const maxY = Math.max(currentY1, currentY2);
          dy = svgHeight - maxY;
        }

       
        this.selectedEl.setAttribute("x1", currentX1 + dx);
        this.selectedEl.setAttribute("y1", currentY1 + dy);
        this.selectedEl.setAttribute("x2", currentX2 + dx);
        this.selectedEl.setAttribute("y2", currentY2 + dy);

        this.#dragOffsetX = e.offsetX;
        this.#dragOffsetY = e.offsetY;
      }
      this.#autoSave();
    });

    window.addEventListener("mouseup", () => {
      this.#dragActive = false;
    });
  }

 
  #createSVG() {
    this.#svg = document.createElementNS(this.#svgns, "svg");

    this.#svg.style.borderColor = "black";
    this.#svg.style.borderWidth = "1px";
    this.#svg.style.borderStyle = "solid";
    this.#svg.style.backgroundColor = "WhiteSmoke";

    this.#svg.setAttribute("width", "100%");
    this.#svg.setAttribute("height", "100%");

   
    this.#svg.addEventListener("click", (e) => {
     
      if (e.target === this.#svg && this.selectedEl) {
        
        this.selectedEl.setAttribute("stroke", "black");
        this.selectedEl.setAttribute("opacity", "1");
        this.selectedEl.removeAttribute("stroke-dasharray");
        this.selectedEl = null;
      }
    });

    this.#enablePointDragging();
    const savedDrawing = localStorage.getItem("savedDrawing");
    if (savedDrawing) {
      const tempContainer = document.createElement("div");
      tempContainer.innerHTML = savedDrawing;

      const childElements = Array.from(
        tempContainer.querySelectorAll("rect, ellipse, line, path")
      );
      childElements.forEach((el) => this.#svg.appendChild(el));

      const elements = this.#svg.querySelectorAll("rect, ellipse, line");

      elements.forEach((el) => {
        this.#enableDrag(el);
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (this.selectedEl && this.selectedEl !== el) {
            this.selectedEl.setAttribute("stroke", "black");
            this.selectedEl.setAttribute("opacity", "1");
            this.selectedEl.removeAttribute("stroke-dasharray");
          }
          this.selectedEl = el;
          this.selectedEl.setAttribute("stroke", "red");
          this.selectedEl.setAttribute("opacity", "0.8");
          this.selectedEl.setAttribute("stroke-dasharray", "5 5");
        });
      });

      const paths = this.#svg.querySelectorAll("path");
      paths.forEach((el) => {
        const d = el.getAttribute("d");
        const coords = [];
        d.split(/[ML]/).forEach((seg) => {
          const trimmed = seg.trim();
          if (!trimmed) return;
          const [x, y] = trimmed.split(" ").map(Number);
          coords.push([x, y]);
        });

        this.#finishedPaths.push(el);

        coords.forEach((p, i) => this.#createDraggablePoint(p[0], p[1], i));
      });
    }
  }

  undo() {
    if (this.#historyList.length === 0) return;
    const lastAction = this.#historyList.pop();

    switch (lastAction.actionType) {
      case "add":
        if (lastAction.element.parentNode) {
          lastAction.element.parentNode.removeChild(lastAction.element);
        }
        break;
      case "delete":
        this.#svg.appendChild(lastAction.element);
        break;

      case "modify":
      case "move":
        for (const attribute in lastAction.data) {
      
          lastAction.element.setAttribute(
            attribute,
            lastAction.data[attribute]
          );
        }
        break;
    }
  }

  clearPaths() {

    if (this.#controlHandles.length > 0) {
      this.#controlHandles.forEach((e) => {
        if (e.controlPoint && e.controlPoint.parentNode) {
          e.controlPoint.parentNode.removeChild(e.controlPoint);
        }
      });
    }

    
    if (this.#activePathElement && this.#activePathElement.parentNode) {
      this.#activePathElement.parentNode.removeChild(this.#activePathElement);
    }


    this.#activePathElement = null;
    this.#pathCoordinates = [];
    this.#controlHandles = [];

   
    this.#finishedPaths.forEach((p) => {
      if (p.parentNode) p.parentNode.removeChild(p);
    });
    
    this.#finishedControlsHandles.forEach((e) => {
      if (e.controlPoint && e.controlPoint.parentNode) {
        e.controlPoint.parentNode.removeChild(e.controlPoint);
      }
    });
    this.#finishedPaths = [];
    this.#finishedControlsHandles = [];
    this.#autoSave();
  }

  saveImage() {
    
    const tempCanvas = document.createElement("canvas");
    const svgContent = new XMLSerializer().serializeToString(this.#svg);
    const svgWidth = this.#svg.clientWidth;
    const svgHeight = this.#svg.clientHeight;
    tempCanvas.width = svgWidth;
    tempCanvas.height = svgHeight;

    const canvasContext = tempCanvas.getContext("2d");
    const tempImage = new Image();
    const svgFile = new Blob([svgContent], {
      type: "image/svg+xml;charset=utf-8",
    });
    const svgURL = URL.createObjectURL(svgFile);
    tempImage.onload = () => {
      canvasContext.drawImage(tempImage, 0, 0);
      URL.revokeObjectURL(svgURL);
      const downloadLink = document.createElement("a");
      downloadLink.href = tempCanvas.toDataURL("image/png", 1.0);
      downloadLink.download = "desen.png";
      downloadLink.click();
    };
    tempImage.src = svgURL;
  }

  saveImageSVG() {
    const svgContent = new XMLSerializer().serializeToString(this.#svg);
    const svgFile = new Blob([svgContent], {
      type: "image/svg+xml;charset=utf-8",
    });
 
    const svgURL = URL.createObjectURL(svgFile);
    const downloadLink = document.createElement("a");
    downloadLink.href = svgURL;
    downloadLink.download = "desen.svg";
    downloadLink.click();

   
    URL.revokeObjectURL(svgURL);
  }
}
