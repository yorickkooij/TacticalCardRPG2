using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using GameManagement.GameObjects;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using UI;
using GameManagement.Animators;
using CardBluePrints;

namespace TacticalCardRPG.UI
{
    class Fight : Window
    {
        List<WindowObject> fightParts = new List<WindowObject>();
        GameObjectList effects = new GameObjectList();

        Unit fromFighter, toFighter;
        FieldCard from, to;
        Action fightDone;
        TextWindowObject title;

        public Fight(FieldCard from, FieldCard to, Action whenDone)
            : base(Settings.standardWindowSettings, new Rectangle(GameEnvironment.Resolution.X / 2 - 300, GameEnvironment.Resolution.Y / 2 - 240, 600, 480))
        {
            fightDone = whenDone;
            this.from = from;
            this.to = to;
            this.settings.draggable = false;
            settings.hasButtons = false;
            SetObjects(new WindowObject[,] { { title = new TextWindowObject("CardFight") } });
            settings.outlinecenter = true;

            UnitSelectInitialize();
        }
        GameTime savedGameTime;
        public override void Update(GameTime gameTime)
        {
            if (ended)
            {
                fightDone();
                return;
            }
            base.Update(gameTime);
            foreach (WindowObject w in fightParts)
                w.Update(gameTime);
            effects.Update(gameTime);
            savedGameTime = gameTime;
        }
        public override void Draw(SpriteBatch s)
        {
            base.Draw(s);
            SpritebatchScissor.ScissorRect(s, PositionBox);
            if (cRect != null) cRect.Draw(null, s);
            foreach (WindowObject w in fightParts)
                w.Draw(s, w.Offset.Point());
            if (currentFromBonus != null) currentFromBonus.Draw(s);
            if (currentToBonus != null) currentToBonus.Draw(s);
            effects.Draw(savedGameTime, s);
            SpritebatchScissor.ScissorRect(s, null);
        }

        public void Remove(Unit u)
        {
            from.RemoveCard(u);
            to.RemoveCard(u);
        }

        void UnitSelectInitialize()
        {
            title.SetString("Choose Unit");
            fightParts.Clear();
            effects.Clear();
            cRect = null;
            fromFighter = null; toFighter = null;

            if (from.UnitCount < 1 || to.UnitCount < 1)
            {
                EndOfFight();
                return;
            }

            Rectangle dest = PositionBox;

            dest.Width = dest.Width / 2;
            dest.Height -= 48;
            dest.Y += 48;

            CardGroupWindow window1 = new CardGroupWindow(from.Units, dest, 2, false, false, false);
            window1.setDelegates(cardPicked, null, null); fightParts.Add(window1);
            dest.X += dest.Width;
            CardGroupWindow window2 = new CardGroupWindow(to.Units, dest, 2, false, false, false);
            window2.setDelegates(cardPicked, null, null); fightParts.Add(window2);

            foreach (Unit u in from.Units)
                if (u != null)
                    u.RemoveBonuses();
            foreach (Unit u in to.Units)
                if (u != null)
                    u.RemoveBonuses();

            if (from.Owner.GetAI != null)
            {
                new Waiter(.3f, () => cardPicked(from.Owner.GetAI.battlePart.chooseCharacter(from.Units, to.Units)));
                window1.setDelegates(null, null, null);
            }
            if (to.Owner.GetAI != null)
            {
                new Waiter(.3f, () => cardPicked(to.Owner.GetAI.battlePart.chooseCharacter(to.Units, from.Units)));
                window2.setDelegates(null, null, null);
            }
        }
        void cardPicked(Card c)
        {
            Unit u = c as Unit;
            if (u.PlacedOn == from)
                fromFighter = u;
            if (u.PlacedOn == to)
                toFighter = u;
            if (fromFighter != null && toFighter != null)
                new NextTick(StartFightAnimation);
        }

        void StartFightAnimation()
        {
            Rectangle playerhalf = PositionBox;
            playerhalf.Height /= 2;
            Rectangle enemyhalf = playerhalf;
            enemyhalf.Y += enemyhalf.Height;

            ImageWindowObject player = new ImageWindowObject(fromFighter.Sprite, 5), enemy = new ImageWindowObject(toFighter.Sprite, 5);
            player.mirror = SpriteEffects.FlipHorizontally;
            new Animator(2f, Easing.EaseOutIn(EasingType.Sine), (float x) =>
            {
                player.Offset = new Vector2(playerhalf.X - player.Size.Width + x * (playerhalf.Width + player.Size.Width), playerhalf.Bottom - player.Size.Height);
                enemy.Offset = new Vector2(enemyhalf.Right - x * (enemyhalf.Width + enemy.Size.Width), enemyhalf.Bottom - enemy.Size.Height);
            }, BonusApplyInitialize);

            fightParts.Clear();
            fightParts.Add(new TilingFightAnimationBackGround(playerhalf, GameEnvironment.ResourceManager.getResource<Texture2D>("fightblueback"), -2f));
            fightParts.Add(new TilingFightAnimationBackGround(enemyhalf, GameEnvironment.ResourceManager.getResource<Texture2D>("fightredback"), 2f));
            fightParts.Add(player); fightParts.Add(enemy);
        }
        private class TilingFightAnimationBackGround : WindowObject
        {
            Rectangle place;
            Texture2D texture;
            float zoom, speed;
            float bgOffset = 0;
            public TilingFightAnimationBackGround(Rectangle place, Texture2D texture, float speed)
                : base()
            {
                this.place = place;
                Offset = new Vector2(place.X, place.Y);
                this.texture = texture;
                zoom = place.Height / texture.Height;
                this.speed = speed;
            }
            public override void Draw(SpriteBatch s, Point Offset)
            {
                base.Draw(s, Offset);
                for (int i = (int)(place.X - bgOffset * zoom - texture.Width * zoom); i < place.Right; i += (int)(zoom * texture.Width))
                {
                    s.Draw(texture, new Vector2(i, place.Top), null, Color.White, 0, Vector2.Zero, zoom, SpriteEffects.None, 1);
                }
            }
            public override void Update(GameTime gameTime)
            {
                base.Update(gameTime);
                bgOffset = (bgOffset + speed) % texture.Width;
            }
        }


        List<CardBonus> fromBonuses = new List<CardBonus>(), toBonuses = new List<CardBonus>();
        BonusDrawable currentFromBonus, currentToBonus;
        UnitInFightDisplay fromDisplay, toDisplay;

        void BonusApplyInitialize()
        {
            title.SetString("Fighting Bonuses");

            foreach (CardBonus b in fromFighter.bonuses)
                if (b.WouldApply()) fromBonuses.Add(b);
            foreach (CardBonus b in toFighter.bonuses)
                if (b.WouldApply()) toBonuses.Add(b);
            fromDisplay = new UnitInFightDisplay(fromFighter);
            toDisplay = new UnitInFightDisplay(toFighter);

            Rectangle dest = PositionBox;
            dest.Width = dest.Width / 2;
            dest.Height -= 48;
            dest.Y += 48;

            Window myChar = new Window(Settings.standardWindowSettings, dest);
            myChar.SetObjects(fromDisplay);
            myChar.settings.draggable = false; myChar.settings.hasButtons = false;
            dest.X += dest.Width;
            Window enemyChar = new Window(Settings.standardWindowSettings, dest);
            enemyChar.SetObjects(toDisplay);
            enemyChar.settings.draggable = false; enemyChar.settings.hasButtons = false;

            fightParts.Clear();
            fightParts.Add(myChar); fightParts.Add(enemyChar);

            BonusIteration();
        }
        void BonusIteration()
        {
            if (fromBonuses.Count == 0 && toBonuses.Count == 0)
            {
                ChooseAttackInitialize();
            }
            else
            {
                currentFromBonus = null;
                currentToBonus = null;
                bool nextIterationassigned = false;
                if (fromBonuses.Count > 0)
                {
                    List<Card> userResponsible = new List<Card>();
                    bool b;
                    fromBonuses[0].WouldApply(out b, ref userResponsible);

                    currentFromBonus = new BonusDrawable(fromBonuses[0], userResponsible[0],
                        new Vector2(PositionBox.Left, PositionBox.Center.Y), new Vector2(PositionBox.Center.X - PositionBox.Width / 4 - 64, PositionBox.Center.Y), BonusIteration, BonusSpriteThing);
                    nextIterationassigned = true;
                    fromBonuses.RemoveAt(0);
                }
                if (toBonuses.Count > 0)
                {
                    List<Card> enemyResponsible = new List<Card>();
                    bool b;
                    toBonuses[0].WouldApply(out b, ref enemyResponsible);
                    Action wd = null;
                    if (!nextIterationassigned) wd = BonusIteration;
                    currentToBonus = new BonusDrawable(toBonuses[0], enemyResponsible[0],
                        new Vector2(PositionBox.Right - 128, PositionBox.Center.Y), new Vector2(PositionBox.Center.X - 64 + PositionBox.Width / 4, PositionBox.Center.Y), wd, BonusSpriteThing);
                    toBonuses.RemoveAt(0);
                }
            }
        }
        public void BonusSpriteThing(Vector2 location, CardBonus b)
        {
            if (b.health > 0) bonusSpriteAnimate(new SpriteGameObject("icon_health2"), location);
            if (b.stealth > 0) bonusSpriteAnimate(new SpriteGameObject("icon_stealth2"), location);
            if (b.melee > 0) bonusSpriteAnimate(new SpriteGameObject("icon_melee2"), location);
            if (b.ranged > 0) bonusSpriteAnimate(new SpriteGameObject("icon_ranged2"), location);
        }
        public void bonusSpriteAnimate(SpriteGameObject s, Vector2 location)
        {
            s.Position = location;
            s.Position -= new Vector2(s.Width / 2, s.Height / 2);
            s.scale = 0;
            Vector2 loc = s.Position;
            Vector2 move = new Vector2(GameEnvironment.Random.Next(-64, 64), -196);
            //Animating the movement and upscaling
            new Animator(1f, Easing.EaseIn(EasingType.Cubic),
                (float x) => { s.Position = loc + x * move; s.scale = 1 + x; });
            //Animating the opacity
            new Animator(.3f, Easing.EaseIn(EasingType.Cubic), (float x) => s.drawColor.A = (byte)(x * 255), () => new Waiter(.4f, () =>
                new Animator(.3f, Easing.EaseOut(EasingType.Cubic), (float x) => s.drawColor.A = (byte)((1 - x) * 255), () => effects.Remove(s))));
            effects.Add(s);
        }

        AttackType fromAttack, toAttack; bool pickedFrom, pickedTo;
        void ChooseAttackInitialize()
        {
            title.SetString("Choose Attack");
            effects.Clear();
            pickedFrom = false; pickedTo = false;

            Rectangle dest = PositionBox;

            dest.Width = dest.Width / 2;
            dest.Height -= 48;
            dest.Y += 48;

            fightParts.Clear();
            fightParts.Add(makeChooseFightWindow(fromFighter, dest));
            dest.X += dest.Width;
            fightParts.Add(makeChooseFightWindow(toFighter, dest));
        }
        Window makeChooseFightWindow(Unit u, Rectangle location)
        {
            bool human = true;
            if (u.Owner.GetAI != null)
            {
                Unit enemy = fromFighter; if (u == enemy) enemy = toFighter;
                new Waiter(.3f, () => PickAttack(u, u.Owner.GetAI.battlePart.chooseAttack(u, enemy)));
                human = false;
            }
            ImageWindowObject stealth = null, melee = null, ranged = null;
            if (u.GetStealth() > 0) { stealth = new ImageWindowObject("icon_stealth", 2, "hover");
                stealth.whenClicked = () => PickAttack(u, AttackType.Stealth); if (!human)stealth.whenClicked = null; }
            if (u.GetMelee() > 0) { melee = new ImageWindowObject("icon_melee", 2, "hover");
                melee.whenClicked = () => PickAttack(u, AttackType.Melee); if (!human) melee.whenClicked = null; }
            if (u.GetRanged() > 0) { ranged = new ImageWindowObject("icon_ranged", 2, "hover");
                ranged.whenClicked = () => PickAttack(u, AttackType.Ranged); if (!human)ranged.whenClicked = null; }
            WindowObject[,] playerobjects = new WindowObject[,] { { new UnitInFightDisplay(u, false) }, { new WindowObject[] { stealth, melee, ranged }.makeTable(true) } };

            Window w = new Window(Settings.standardWindowSettings, location);
            w.SetObjects(playerobjects);
            w.settings.draggable = false; w.settings.hasButtons = false;

            return w;
        }

        void PickAttack(Unit fighter, AttackType attack)
        {
            if (fighter == fromFighter) { fromAttack = attack; pickedFrom = true; }
            if (fighter == toFighter) { toAttack = attack; pickedTo = true; }
            if (pickedFrom && pickedTo) new NextTick(FightAnimationStart);
        }

        CardInFight fromInFightRep, toInFightRep;
        ColoredRectangle cRect;
        void FightAnimationStart()
        {
            fightParts.Clear();

            Rectangle drawField = this.PositionBox;
            drawField.X += drawField.Width / 6; drawField.Y += drawField.Height / 4;
            drawField.Width = (drawField.Width * 2) / 3; drawField.Height /= 2;

            cRect = new ColoredRectangle(new Point(drawField.Width, drawField.Height), new Color(30, 35, 40));
            cRect.Position = new Vector2(drawField.X, drawField.Y);

            fightParts.Add(fromInFightRep = new CardInFight(fromFighter, fromAttack, true,
                new Vector2(drawField.Left - 164, drawField.Center.Y - 128), new Vector2(drawField.X + 64, drawField.Center.Y - 64),
                AddClashEffect));
            fightParts.Add(toInFightRep = new CardInFight(toFighter, toAttack, false,
                new Vector2(drawField.Right + 100, drawField.Center.Y - 128), new Vector2(drawField.X + drawField.Width - 192, drawField.Center.Y - 64)));
        }
        void AddClashEffect()
        {
            effects.Add(new ClashEffect(this.PositionBox.Center.Vector2(), AddCombatEffects));
        }
        void AddCombatEffects()
        {
            effects.Clear();
            bool effect = false;
            switch (fromAttack)
            {
                case (AttackType.Melee):
                    if (toAttack != AttackType.Ranged)
                    {
                        effects.Add(FightEffect.Slash(toInFightRep.toGameObjectDirtyHack(), EffectDone));
                        toFighter.HealthDown(fromFighter.GetMelee());
                        toInFightRep.healthcolor = Color.Red;
                        effect = true;
                    }
                    break;
                case (AttackType.Ranged):
                    if (toAttack != AttackType.Stealth)
                    {
                        effects.Add(FightEffect.ArrowHit(toInFightRep.toGameObjectDirtyHack(), EffectDone));
                        toFighter.HealthDown(fromFighter.GetRanged());
                        toInFightRep.healthcolor = Color.Red;
                        effect = true;
                    }
                    break;
                case (AttackType.Stealth):
                    if (toAttack != AttackType.Melee)
                    {
                        effects.Add(FightEffect.StealthHit(toInFightRep.toGameObjectDirtyHack(), EffectDone));
                        toFighter.HealthDown(fromFighter.GetStealth());
                        toInFightRep.healthcolor = Color.Red;
                        effect = true;
                    }
                    break;
            }
            Action effectDone = null; if (!effect) effectDone = EffectDone;
            switch (toAttack)
            {
                case (AttackType.Melee):
                    if (fromAttack != AttackType.Ranged)
                    {
                        effects.Add(FightEffect.Slash(fromInFightRep.toGameObjectDirtyHack(), effectDone));
                        fromFighter.HealthDown(toFighter.GetMelee());
                        fromInFightRep.healthcolor = Color.Red;
                    }
                    break;
                case (AttackType.Ranged):
                    if (fromAttack != AttackType.Stealth)
                    {
                        effects.Add(FightEffect.ArrowHit(fromInFightRep.toGameObjectDirtyHack(), effectDone));
                        fromFighter.HealthDown(toFighter.GetRanged());
                        fromInFightRep.healthcolor = Color.Red;
                    }
                    break;
                case (AttackType.Stealth):
                    if (fromAttack != AttackType.Melee)
                    {
                        effects.Add(FightEffect.StealthHit(fromInFightRep.toGameObjectDirtyHack(), effectDone));
                        fromFighter.HealthDown(toFighter.GetStealth());
                        fromInFightRep.healthcolor = Color.Red;
                    }
                    break;
            }
        }

        void EffectDone()
        {
            effects.Clear();
            bool done = false;
            if (toFighter.GetHealth() <= 0)
            {
                effects.Add(FightEffect.Fade(toInFightRep.toGameObjectDirtyHack(), FadeDone));
                Remove(toFighter);
                done = true;
            }
            if (fromFighter.GetHealth() <= 0)
            {
                Action fadeDone = null; if (!done) fadeDone = FadeDone;
                effects.Add(FightEffect.Fade(fromInFightRep.toGameObjectDirtyHack(), fadeDone));
                Remove(fromFighter);
                done = true;
            }
            if (!done)
                ChooseAttackInitialize();
        }
        void FadeDone()
        {
            UnitSelectInitialize();
        }
        bool ended;
        void EndOfFight()
        {
            if (ended) return;
            ended = true;
            if (from.UnitCount > 0 && to.UnitCount == 0)
            {
                to.Owner = from.Owner;
                //(GameStateManager.Get.getGameState("PlayingMode") as PlayingMode).Move(player, enemy);
                PlayingMode.cardUI.fieldRep.highLights.Update();
            }
            fightDone();
        }
    }

    public enum AttackType : int
    {
        Stealth,
        Melee,
        Ranged
    }
}
