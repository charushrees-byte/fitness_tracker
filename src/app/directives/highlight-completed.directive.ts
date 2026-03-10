import { Directive, ElementRef, Input, OnChanges, Renderer2, SimpleChanges } from '@angular/core';

@Directive({ selector: '[appHighlightCompleted]' })
export class HighlightCompletedDirective implements OnChanges {
  @Input() appHighlightCompleted = false;

  constructor(private readonly el: ElementRef<HTMLElement>, private readonly renderer: Renderer2) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (!('appHighlightCompleted' in changes)) {
      return;
    }

    if (this.appHighlightCompleted) {
      this.renderer.setStyle(this.el.nativeElement, 'border-left', '4px solid #127c74');
      this.renderer.setStyle(this.el.nativeElement, 'background', 'rgba(18, 124, 116, 0.08)');
    } else {
      this.renderer.removeStyle(this.el.nativeElement, 'border-left');
      this.renderer.removeStyle(this.el.nativeElement, 'background');
    }
  }
}
