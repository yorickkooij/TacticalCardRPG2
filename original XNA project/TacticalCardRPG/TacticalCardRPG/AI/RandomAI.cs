using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.TurnManagement;
using GameManagement;
using GameManagement.Animators;

namespace TacticalCardRPG.AI
{
    class RandomAI:AbstractAI
    {
        public RandomAI(Player myPlayer)
            :base(new CardPlaceAI(),new BasicBattleAI(),new MovementAI(), myPlayer)
        {
        }
        public override void StartCardPlacePhase(Action onDone)
        {
            while (myPlayer.UI.TryDrawCardFromDeck())//start drawing cards
            {
                new Waiter(.3f, () => StartCardPlacePhase(onDone));
                return;
            }
            PlaceMove[] moves = cardplacePart.getMoves(PlayingMode.cardField, myPlayer.Hand.GetCards(), myPlayer);
            if (moves.Length < 1)
            {
                onDone();
                return;
            }
            moves[GameEnvironment.Random.Next(moves.Length - 1)].Execute(PlayingMode.cardField);
            new Waiter(.4f, () => StartCardPlacePhase(onDone));
        }

        public override void StartMovementPhase(Action onDone)
        {
            IMove[] moves = movePart.getMoves(PlayingMode.cardField, myPlayer);
            if (moves.Length < 1)
            {
                onDone();
                return;
            }
            IMove nextMove = moves[GameEnvironment.Random.Next(moves.Length - 1)];
            nextMove.Execute(PlayingMode.cardField);
            if (!(nextMove is AttackMove)) // attacking pauses the movement phase because there is interaction here.
                new Waiter(.4f, () => StartMovementPhase(onDone));
        }
    }
}
