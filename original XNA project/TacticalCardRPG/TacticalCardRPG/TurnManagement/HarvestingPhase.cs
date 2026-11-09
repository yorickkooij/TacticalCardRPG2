using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using GameManagement.Animators;

namespace TacticalCardRPG.TurnManagement
{
    class HarvestingPhase : CardGameTurnPhase
    {
        HarvestType type = HarvestType.Food;
        List<FieldCard> harvestCards = new List<FieldCard>();
        List<HarvestingIteration> iterations = new List<HarvestingIteration>();
        bool done = false;

        public HarvestingPhase(Player p)
            :base(p)
        {

        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            List<HarvestingIteration> donelist = new List<HarvestingIteration>();
            foreach (HarvestingIteration i in iterations)
            {
                i.Update(gameTime);
                if(i.done)donelist.Add(i);
            }
            foreach (HarvestingIteration i in donelist) iterations.Remove(i);
            if (done && iterations.Count == 0)
                exiting = true;
        }
        public override void Activate()
        {
            new TextFade("Player " + this.Player.Id + "'s Turn");
            player.AP = 5;
            if (player.UI != null)
            {
                player.UI.ShowHand = false;
                PlayingMode.cardUI = player.UI;
                player.UI.Resize();
            }
            player.infoTab.Extended = true;
            new Waiter(1f,Next);
            player.UI.fieldRep.highLights.Update();
        }
        public override void Exit()
        {
            harvestCards.Clear();
            type = HarvestType.Food;
            done = false;
            base.Exit();
        }
        void Next()
        {
            foreach (FieldCard c in PlayingMode.cardField.cardField)
            {
                if (c != null)
                    if(c.Owner == player)
                    switch (type)
                    {
                        case (HarvestType.Food): if (c.Food > 0) harvestCards.Add(c); break;
                        case (HarvestType.Wood): if (c.Wood > 0) harvestCards.Add(c); break;
                        case (HarvestType.Metal): if (c.Metal > 0) harvestCards.Add(c); break;
                        case (HarvestType.AP): if (c.AP > 0) harvestCards.Add(c); break;
                    }
            }
            IterateHarvests();
        }
        void IterateHarvests()
        {
            if (harvestCards.Count == 0)
            {
                if (type != HarvestType.AP)
                {
                    type++;
                    new Waiter(0.3f, Next);
                }
                else
                    done = true;
                return;
            }
            FieldCard f = harvestCards[0];
            harvestCards.Remove(f);
            Point loc = player.UI.fieldRep.CardScreenPosition(f).Value.Center;
            iterations.Add(HarvestingIteration.Make(type, f, new Vector2(loc.X, loc.Y), player.infoTab.ImageLocation(type)));
            new Waiter(0.15f, IterateHarvests);
        }
        static void Harvest(FieldCard c)
        {
            Player p = c.Owner;
            p.Wood += c.Wood;
            p.Food += c.Food;
            p.AP += c.AP;
        }
    }
}
