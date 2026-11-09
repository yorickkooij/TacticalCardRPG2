using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System;
using GameManagement;
using TacticalCardRPG.AI;

namespace TacticalCardRPG.TurnManagement
{
    class MovementPhase : CardGameTurnPhase
    {
        public MovementPhase(Player p)
            :base(p)
        {

        }
        public override void Activate()
        {
            base.Activate();
            new TextFade("Movement Phase", TryAI, true);
            if (player.UI != null) { player.UI.ShowHand = false; }
            player.UI.CanMove = true;
        }

        public override void TryAI()
        {
            if (this.player.GetAI != null)
                this.player.GetAI.StartMovementPhase(() => this.exiting = true); // the bot automatically goes to the next phase
        }

        public override void Exit()
        {
            base.Exit();
            player.UI.CanMove = false;
            player.infoTab.Extended = false;
        }
    }
}
