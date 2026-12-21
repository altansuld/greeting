import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { dealCard, firstCard, openingCard } from './data/random-card';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('has no greeting choices to pick from', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.chip')).toBeNull();
  });

  it('shows the blossom tree on the home page', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-blossom-tree canvas')).toBeTruthy();
  });

  it('flips the card open from the home page', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.home') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.card3d')?.classList).toContain('opened');
    expect(el.querySelector('.home')?.classList).toContain('leaving');
    expect(el.querySelector('app-blossom-tree')?.classList).toContain('dimmed');
  });

  it('deals a different card on "Another card"', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    fixture.detectChanges();
    const before = app.card();
    app.anotherCard();
    fixture.detectChanges();
    expect(app.card().id).toBe(before.id + 1);
    expect(app.card().occasion).not.toBe(before.occasion);
    const headline = (fixture.nativeElement as HTMLElement).querySelector('.headline')?.textContent;
    expect(headline).toContain(app.card().occasion.label.split(' ')[0]);
  });
});

describe('dealCard', () => {
  it('always opens with "Dear Monita"', () => {
    expect(firstCard().occasion.label).toBe('Dear Monita');
    for (let i = 0; i < 20; i++) {
      expect(openingCard().occasion.label).toBe('Dear Monita');
    }
  });

  it('never deals "Dear Monita" after the opening card', () => {
    let card = openingCard();
    for (let i = 0; i < 100; i++) {
      card = dealCard(card);
      expect(card.occasion.label).not.toBe('Dear Monita');
    }
  });

  it('never repeats the previous greeting, quote or style', () => {
    let card = firstCard();
    for (let i = 0; i < 100; i++) {
      const next = dealCard(card);
      expect(next.occasion).not.toBe(card.occasion);
      expect(next.quote).not.toBe(card.quote);
      expect(next.themeId).not.toBe(card.themeId);
      card = next;
    }
  });
});
