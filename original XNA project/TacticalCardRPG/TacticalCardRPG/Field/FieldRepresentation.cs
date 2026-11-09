using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.Cards;
using GameManagement.Animators;
using GameManagement.Sound;
using TacticalCardRPG.TurnManagement;
using GameManagement.UI;
using TacticalCardRPG.UI;
using CardBluePrints;

namespace TacticalCardRPG
{
    public class FieldRepresentation : GameObject
    {
        public Field field;
        public bool drawSelection = true;
        public bool canMove = false;
        public Point? CardSelected = null;

        public Texture2D emptyspot, hoverfight, hovermove, hover, selection, blueTile, whiteTile;
        SelectionTrail activetrail;

        List<GameObject> effects = new List<GameObject>();
        Player player;
        public PlayerHighLights highLights;

        public Rectangle ScreenLocation;

        public FieldRepresentation(CardsUI ui)
            : base("cardfield")
        {
            this.field = PlayingMode.cardField;
            this.player = ui.Player;
            highLights = new PlayerHighLights(this);
            emptyspot = GameEnvironment.ResourceManager.getResource<Texture2D>("emptyspot");
            hover = GameEnvironment.ResourceManager.getResource<Texture2D>("hover");
            hovermove = GameEnvironment.ResourceManager.getResource<Texture2D>("hover_move");
            hoverfight = GameEnvironment.ResourceManager.getResource<Texture2D>("hover_attack");
            selection = GameEnvironment.ResourceManager.getResource<Texture2D>("selected");
            blueTile = GameEnvironment.ResourceManager.getResource<Texture2D>("tile blue");
            whiteTile = GameEnvironment.ResourceManager.getResource<Texture2D>("tile white");
            ScreenLocation = ui.FieldRect;
        }
        public FieldRepresentation(Field cardField, Rectangle screenloc)
            : base("cardfield")
        {
            this.field = cardField;
            highLights = new PlayerHighLights(this);
            emptyspot = GameEnvironment.ResourceManager.getResource<Texture2D>("emptyspot");
            hover = GameEnvironment.ResourceManager.getResource<Texture2D>("hover");
            hovermove = GameEnvironment.ResourceManager.getResource<Texture2D>("hover_move");
            hoverfight = GameEnvironment.ResourceManager.getResource<Texture2D>("hover_attack");
            selection = GameEnvironment.ResourceManager.getResource<Texture2D>("selected");
            blueTile = GameEnvironment.ResourceManager.getResource<Texture2D>("tile blue");
            whiteTile = GameEnvironment.ResourceManager.getResource<Texture2D>("tile white");
            ScreenLocation = screenloc;
        }

        private Rectangle placeOfCard(int x, int y)
        {
            int xpos = (int)((Card.XTileSize + Card.spaceBetween) * x + position.X);
            int ypos = (int)((Card.YTileSize + Card.spaceBetween) * y + position.Y);
            return new Rectangle(xpos, ypos, Card.XTileSize, Card.YTileSize);
        }
        private Rectangle absolutePlaceOfCard(int x, int y)
        {
            int xpos = (int)((Card.XTileSize + Card.spaceBetween) * x);
            int ypos = (int)((Card.YTileSize + Card.spaceBetween) * y);
            return new Rectangle(xpos, ypos, Card.XTileSize, Card.YTileSize);
        }
        private Rectangle absolutePlaceOfCard(Point p)
        {
            return absolutePlaceOfCard(p.X, p.Y);
        }

        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            base.Draw(gameTime, s);
            //drawing the board
            Rectangle visibleparts = new Rectangle(-(int)position.X / (Card.XTileSize + Card.spaceBetween), -(int)position.Y / (Card.XTileSize + Card.spaceBetween),
                ScreenLocation.Width / (Card.XTileSize + Card.spaceBetween), ScreenLocation.Height / (Card.XTileSize + Card.spaceBetween));
            visibleparts.X--; visibleparts.Width += visibleparts.X + 3;
            visibleparts.Y--; visibleparts.Height += visibleparts.Y + 3;
            visibleparts.X = Math.Max(0, visibleparts.X); visibleparts.Y = Math.Max(0, visibleparts.Y);
            visibleparts.Width = Math.Min(field.xSize, visibleparts.Width); visibleparts.Height = Math.Min(field.ySize, visibleparts.Height);

            for (int x = visibleparts.X; x < visibleparts.Width; x++)
                for (int y = visibleparts.Y; y < visibleparts.Height; y++)
                {
                    Rectangle place = placeOfCard(x, y);
                    place.X -= Card.spaceBetween / 2;
                    place.Y -= Card.spaceBetween / 2;
                    place.Width += Card.spaceBetween;
                    place.Height += Card.spaceBetween;
                    if ((x % 2 == 0 && y % 2 == 0) || (x % 2 == 1 && y % 2 == 1))
                        s.Draw(blueTile, place, Color.White);
                    else
                        s.Draw(whiteTile, place, Color.White);
                }
            highLights.Draw(gameTime, s);
            //drawing the cards
            for (int x = visibleparts.X; x < visibleparts.Width; x++)
                for (int y = visibleparts.Y; y < visibleparts.Height; y++)
                {
                    if (field.cardField[x, y] != null && (field.cardField[x, y] is Equipable || field.cardField[x, y] is FieldCard))
                    {
                        field.cardField[x, y].Draw(s, new Vector2((Card.XTileSize + Card.spaceBetween) * x, (Card.YTileSize + Card.spaceBetween) * y) + position);
                    }
                    else
                        if (field.hasNeighbours(x, y, PlayingMode.turns.ActivePlayer))
                            s.Draw(emptyspot, placeOfCard(x, y), Color.White);
                }
            DrawHover(s);
            if (CardSelected != null)
            {
                s.Draw(selection, placeOfCard(CardSelected.Value.X, CardSelected.Value.Y), Color.White);
            }
            if (activetrail != null)
            {
                activetrail.Draw(s, position);
            }
            foreach (GameObject obj in effects)
                obj.Draw(gameTime, s);
        }
        Tooltip lasttip;
        public override void Update(GameTime gameTime)
        {
            InputHelper Input = InputHelper.Get;
            base.Update(gameTime);
            if (Input.IsKeyDown(Keys.W))
                position.Y += (float)(512 * gameTime.ElapsedGameTime.TotalSeconds);
            if (Input.IsKeyDown(Keys.A))
                position.X += (float)(512 * gameTime.ElapsedGameTime.TotalSeconds);
            if (Input.IsKeyDown(Keys.S))
                position.Y -= (float)(512 * gameTime.ElapsedGameTime.TotalSeconds);
            if (Input.IsKeyDown(Keys.D))
                position.X -= (float)(512 * gameTime.ElapsedGameTime.TotalSeconds);
            if (Input.KeyPressed(Keys.OemMinus))
                Card.zoom(false, Card.zoomlevel > 1);
            if (Input.KeyPressed(Keys.OemPlus))
                Card.zoom(true, true);
            int x = (int)-position.X;
            int y = (int)-position.Y;

            Point leftTop = new Point(FieldBox().X, FieldBox().Y);
            Point RightBottom = new Point(FieldBox().Right, FieldBox().Bottom);

            if (x < leftTop.X) x = leftTop.X;
            if (y < leftTop.Y) y = leftTop.Y;

            if (ScreenLocation.Width < FieldBox().Width)
            {
                if (x > RightBottom.X - ScreenLocation.Width)
                    x = RightBottom.X - ScreenLocation.Width;
            }
            else x = leftTop.X;

            if (ScreenLocation.Height < FieldBox().Height)
            {
                if (y > (RightBottom.Y) - ScreenLocation.Height)
                    y = RightBottom.Y - ScreenLocation.Height;
            }
            else y = leftTop.Y;

            position = new Vector2(-x, -y);


            if (Input.MouseLeftButtonPressed())
            {
                if (CardSelected == HoverCardGridPlace(Input.MPos))
                {
                    CardSelected = null;
                    PlayingMode.cardUI.info.noActiveCard();
                }
                else
                {
                    if (HoverCard(Input.MPos) != null)
                    {
                        if (CardSelected != null)
                        {
                            Action(field.GetCard(CardSelected.Value), HoverCard(Input.MPos));
                        }
                        else
                        {
                            CardSelected = HoverCardGridPlace(Input.MPos);
                            PlayingMode.cardUI.info.setCard(HoverCard(Input.MPos), true);
                        }
                    }
                }
            }
            if (Input.MouseRightButtonPressed())
            {
                if (GameState.Current.tip == lasttip && lasttip != null)
                    GameState.Current.tip.deleteTip = true;
                else
                {
                    Card c = HoverCard(Input.MPos);
                    if (c != null)
                    {
                        (c as Card).ToolTip(HoverCardPlace(Input.MPos).Value, false);
                        lasttip = GameState.Current.tip;
                    }
                }
            }
            if (CardSelected != null && canMove)
            {
                Point from = CardSelected.Value;
                if (HoverCard(Input.MPos) == null) { activetrail = null; return; }
                if ((field.GetCard(CardSelected.Value)as FieldCard).UnitCount < 1) return;
                Point to = HoverCardGridPlace(Input.MPos).Value;
                if (from == to) { activetrail = null; return; }
                if (activetrail == null || activetrail.path == null) {
                    activetrail = new SelectionTrail(field.PathFind(from, to, player)); return; }
                if (activetrail.path.firstnode.location != from || activetrail.path.lastnode.location != to)
                    activetrail = new SelectionTrail(field.PathFind(from, to, player));
            }
            //highLights.drawingThisPlayer = null;
            //if (HoverCard(Input.MPos) != null) highLights.drawingThisPlayer = HoverCard(Input.MPos).Owner;
        }
        bool FirstCardPlaced(Player p)
        {
            foreach (Card c in field.cardField)
                if (c != null) if (c.Owner == p) return true;
            return false;
        }
        public void AnimateBonuses(List<CardBonus> bonuses)
        {
            foreach (CardBonus b in bonuses)
            {
                BonusEffect(b, absolutePlaceOfCard(field.GridPlaceOfCard(b.owner).Value).Center);
            }
        }
        public bool DropCard(Card c)
        {
            if (c.Owner != PlayingMode.ActivePlayer) return false;
            Point p = (Point)HoverCardGridPlace(InputHelper.Get.MPos);
            CardSelected = null;
            return field.DropCard(c, p);
        }
        public bool ForceDropCard(Card c)
        {
            if (HoverCardGridPlace(InputHelper.Get.MPos) == null) return false;
            Point p = HoverCardGridPlace(InputHelper.Get.MPos).Value;
            CardSelected = null;
            return field.ForceDrop(c, p);
        }
        public void DroppedCard(Card c)
        {
            new Animator(.2f, Easing.Ease(2f, EasingType.Cubic), (float x) => c.zoomMultiplier = .8f + .2f * x);
            SoundManager.PlaySound("Sound/letter", true);
        }
        public void BonusEffect(CardBonus b, Point place)
        {
            Vector2 location = new Vector2(place.X, place.Y);
            if (b.health > 0) bonusSpriteAnimate(new SpriteGameObject("icon_health2"), location);
            if (b.stealth > 0) bonusSpriteAnimate(new SpriteGameObject("icon_stealth2"), location);
            if (b.melee > 0) bonusSpriteAnimate(new SpriteGameObject("icon_melee2"), location);
            if (b.ranged > 0) bonusSpriteAnimate(new SpriteGameObject("icon_ranged2"), location);

            if (b.food > 0) bonusSpriteAnimate(new SpriteGameObject("icon_food"), location);
            if (b.wood > 0) bonusSpriteAnimate(new SpriteGameObject("icon_wood"), location);
            if (b.metal > 0) bonusSpriteAnimate(new SpriteGameObject("icon_metal"), location);
            if (b.ap > 0) bonusSpriteAnimate(new SpriteGameObject("icon_ap"), location);
            if (b.travelcost > 0) bonusSpriteAnimate(new SpriteGameObject("icon_ap"), location);
        }
        public void bonusSpriteAnimate(SpriteGameObject s, Vector2 location)
        {
            s.Position = location;
            s.Position -= new Vector2(s.Width / 2, s.Height / 2);
            s.scale = 0;
            //s.drawColor.A = 0;
            Vector2 loc = s.Position;
            Vector2 move = new Vector2(0, -128);
            new Animator(1f, Easing.EaseIn(EasingType.Cubic),
                (float x) => { s.Position = position + loc + x * move; s.scale = 1 + .5f * x; });
            new Animator(.3f, Easing.EaseIn(EasingType.Cubic), (float x) => s.drawColor.A = (byte)(x * 255), () => new Waiter(.4f, () =>
                new Animator(.3f, Easing.EaseOut(EasingType.Cubic), (float x) => s.drawColor.A = (byte)((1 - x) * 255), () => effects.Remove(s))));
            effects.Add(s);
        }
        Rectangle? HoverCardPlace(Vector2 MPos)
        {
            Point? p = HoverCardGridPlace(MPos);
            if (p == null) return null;
            try { return placeOfCard(p.Value.X, p.Value.Y); }
            catch { return null; }
        }
        Point? HoverCardGridPlace(Vector2 MPos)
        {
            Point mPos = new Point((int)MPos.X, (int)MPos.Y);
            Rectangle box = new Rectangle(-Card.spaceBetween, -Card.spaceBetween,
                (Card.XTileSize + Card.spaceBetween) * field.xSize + Card.spaceBetween,
                (Card.YTileSize + Card.spaceBetween) * field.ySize + Card.spaceBetween);
            mPos.X -= (-Card.spaceBetween + (int)position.X);
            mPos.Y -= (-Card.spaceBetween + (int)position.Y);

            if (box.Contains(mPos))
            {
                int TileXsize = box.Width / field.xSize;
                int TileYsize = box.Height / field.ySize;

                return new Point(mPos.X / TileXsize, mPos.Y / TileYsize);
            }
            return null;
        }
        FieldCard HoverCard(Vector2 MPos)
        {
            Point? p = HoverCardGridPlace(MPos);
            if (p == null) return null;
            try { return field.cardField[p.Value.X, p.Value.Y] as FieldCard; }
            catch { return null; }
        }
        public Rectangle? CardScreenPosition(Card c)
        {
            Point? p = field.GridPlaceOfCard(c);
            if (p == null) return null;
            else return placeOfCard(p.Value.X, p.Value.Y);
        }
        Rectangle FieldBox()
        {
            int x = -Card.spaceBetween;
            int y = -Card.spaceBetween - PlayingMode.ActivePlayer.infoTab.Height;
            int width = (Card.XTileSize + Card.spaceBetween) * field.xSize + Card.spaceBetween;
            int height = (Card.YTileSize + Card.spaceBetween) * field.ySize + PlayingMode.ActivePlayer.infoTab.Height + Card.spaceBetween;
            return new Rectangle(x, y, width, height);
        }
        Point Dimensions()
        {
            int width = (Card.XTileSize + Card.spaceBetween) * field.xSize;
            int height = (Card.YTileSize + Card.spaceBetween) * field.ySize;
            return new Point(width, height);
        }
        public Card Active()
        {
            if (CardSelected != null)
                return field.cardField[CardSelected.Value.X, CardSelected.Value.Y];
            if (drawSelection)
                return HoverCard(InputHelper.Get.MPos);
            return null;
        }
        public bool ClickedCard()
        {
            return CardSelected != null;
        }

        void Action(Card from, Card to)
        {
            if (!canMove) return;
            if (from != null && to != null)
            {
                if (activetrail != null) if (activetrail.path != null)
                        (GameStateManager.Get.getGameState("PlayingMode") as PlayingMode).Move(from, to, (int)activetrail.path.pathCost);
            }
            if (from.Owner != to.Owner && from.Owner == PlayingMode.turns.ActivePlayer)
                if (field.CardsNeighbours(from).Contains<Card>(to))
                    PlayingMode.Fight(from, to);
            CardSelected = null;
            PlayingMode.cardUI.info.noActiveCard();
            activetrail = null;
        }
        void DrawHover(SpriteBatch s)
        {
            Rectangle? cardHovered;
            {
                if ((cardHovered = HoverCardPlace(InputHelper.Get.MPos)) != null && drawSelection)
                {
                    if (CardSelected != null)
                    {
                        Card hovered = HoverCard(InputHelper.Get.MPos);
                        Card active = field.cardField[CardSelected.Value.X, CardSelected.Value.Y];
                        if (activetrail != null)
                        {
                            if (activetrail.path != null)
                                s.Draw(hovermove, (Rectangle)cardHovered, Color.White);
                        }

                        if (active != null && hovered != null)
                            if (active.Owner != hovered.Owner && active.Owner == PlayingMode.turns.ActivePlayer)
                                if (field.CardsNeighbours(active).Contains<Card>(hovered) && canMove)
                                    s.Draw(hoverfight, (Rectangle)cardHovered, Color.White);
                    }
                    else
                        s.Draw(hover, (Rectangle)cardHovered, Color.White);
                }
            }
        }
        /// <summary>
        /// Lower intensity means faster shaking.
        /// </summary>
        public void ScreenShake(float maxDistance, float intensity = .1f, float duration = 1f)
        {
            new screenShake(this, maxDistance, intensity, duration);
        }
        private class screenShake
        {
            Vector2 offset = Vector2.Zero;
            FieldRepresentation rep;
            float maxdistance, intensity;
            int shakesleft;
            public screenShake(FieldRepresentation rep, float maxDistance, float intensity, float duration)
            {
                if (rep == null) return;
                maxdistance = maxDistance;
                shakesleft = (int)(duration / intensity);
                this.intensity = intensity;
                this.rep = rep;
                Iterate();
            }
            void Iterate()
            {
                Vector2 current = offset;
                if (shakesleft < 1)
                {
                    new Animator(intensity, Easing.EaseIn(EasingType.Cubic), (float x) => { Update((1 - x) * current); }, done);
                    return;
                }
                float newLength = (float)GameEnvironment.Random.NextDouble() * maxdistance;
                float newangle = (float)(GameEnvironment.Random.NextDouble() * Math.PI * 2);
                Vector2 targetOffset = new Vector2((float)Math.Cos(newangle) * newLength, (float)Math.Sin(newangle) * newLength);

                new Animator(intensity, Easing.EaseIn(EasingType.Linear), (float x) => { Update((1 - x) * current + x * targetOffset); }, Iterate);
                shakesleft--;
                intensity *= 1.03f;
                maxdistance *= .97f;
            }
            void Update(Vector2 newOffset)
            {
                rep.position += newOffset - offset;
                offset = newOffset;
            }
            void done()
            {
                rep.position -= offset;
            }
        }
    }
}
