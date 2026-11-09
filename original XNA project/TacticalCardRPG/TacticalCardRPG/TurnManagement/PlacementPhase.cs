using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.AI;

namespace TacticalCardRPG.TurnManagement
{
    class PlacementPhase : CardGameTurnPhase
    {
        public PlacementPhase(Player p)
            : base(p)
        {
        }
        public override void Activate()
        {
            base.Activate();
            new TextFade("Placement Phase", TryAIPlace, true);
            if (player.UI != null) { player.UI.ShowHand = true; }
            player.Deck.DrawsLeft = 10;
        }
        void TryAIPlace()
        {
            if (this.player.GetAI != null)
                this.player.GetAI.StartCardPlacePhase(() => this.exiting = true);
        }
        public override void Exit()
        {
            base.Exit();
            if (player.UI != null) { player.UI.ShowHand = false; }
        }
    }
}
